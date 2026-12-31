import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import pg from 'pg'
import { executionProtocolVersion } from '@clideck/admin-contracts'
import type { Database } from '../src/db.js'
import { sha256Label } from '../src/crypto.js'
import {
  getKnowledgeLearningProgress, queueUnknownKnowledgeDemand,
  recoverUnqueuedKnowledgeDemands, reportKnowledgeGap
} from '../src/domain/mcp-observability.js'
import { claimPipelineTask, ensurePipelineWork, submitSourceDiscovery } from '../src/domain/pipeline.js'
import { demandDiagnosisAgentArtifactSchema, replayDemandCoverage } from '../src/domain/demand-intelligence.js'
import { publicNetworkContext, resolveNetworkContext } from '../src/domain/context.js'
import { adviseNetworkUpgrade } from '../src/domain/upgrade.js'
import { technicalRequestScope } from '../src/domain/technical-demand.js'
import { createApiApp } from '../src/http/api-app.js'
import { createLogger } from '../src/logger.js'
import { createMetrics } from '../src/metrics.js'
import { createTestConfig, integrationDatabaseUrl } from './helpers.js'

const suite = integrationDatabaseUrl ? describe : describe.skip
suite('urgent learning reliability', () => {
  const pool = new pg.Pool({ connectionString: integrationDatabaseUrl, max: 24 })
  const config = createTestConfig()
  afterAll(() => pool.end())
  const context = { vendor: 'Cisco', operating_system: 'IOS XE' }
  const question = () => `Inspect MACsec learning fixture ${randomUUID()}`
  async function transaction(run: (db: Database, client: pg.PoolClient) => Promise<void>) {
    const client = await pool.connect()
    await client.query('BEGIN')
    const db = {
      query: client.query.bind(client),
      connect: async () => ({ query: (sql: string | pg.QueryConfig, values?: unknown[]) =>
        typeof sql === 'string' && /^(BEGIN|COMMIT|ROLLBACK)$/.test(sql.trim())
          ? Promise.resolve({ rows: [] }) : client.query(sql, values), release: () => undefined })
    } as unknown as Database
    try { await run(db,client) } finally { await client.query('ROLLBACK'); client.release() }
  }
  it.each([
    ['Pure Storage FlashArray//X70 R3 (FA-X70R3)', 'Purity//FA', '6.1.14', '6.6.8', 'Pure Storage', 'pure-storage'],
    ['FA-X70R3', 'Purity//FA', '6.1.14-log4shell-plus', '6.12.5', 'Pure Storage', 'pure-storage'],
    ['FortiGate 50G', 'FortiOS', '7.6.6', '7.6.8', 'Fortinet', 'fortinet'],
    ['Cloudflare cloudflared amd64', 'Ubuntu Linux with systemd and Docker Compose', '2026.8.2', '2026.10.3', 'Cloudflare', 'technical-operations']
  ])('preserves the upgrade subject and unknown status for %s', async (model, os, current, target, vendor, slug) => {
    await transaction(async (db, client) => {
      const input = { model, operating_system: os, current_version: current, target_version: target, enabled_features: [] }
      const output = adviseNetworkUpgrade(input)
      expect(output).toMatchObject({ status: 'unknown', applicability: { vendor }, procedure: [] })
      await client.query('SET LOCAL ROLE clideck_mcp_api')
      const id = await queueUnknownKnowledgeDemand(db, 'advise_network_upgrade', input, output)
      expect(id).toBeTruthy()
      expect(await queueUnknownKnowledgeDemand(db, 'advise_network_upgrade', input, output)).toBe(id)
      await client.query('RESET ROLE')
      const { rows: [row] } = await client.query(`SELECT d.question,d.context,c.vendor_slug,c.version_branch
        FROM knowledge_demands d JOIN coverage_targets c ON c.id=d.coverage_target_id WHERE d.id=$1`, [id])
      expect(row.question).toBe(`Upgrade ${model} ${os} from ${current} to ${target}`)
      expect(row.context).toMatchObject({ vendor, initial_answer_status: 'unknown' })
      expect(row.vendor_slug).toBe(slug)
      if (slug === 'technical-operations') {
        const scope = technicalRequestScope(row.question, row.context)
        expect(scope).toMatchObject({ component: 'cloudflared', component_version: current, operating_system: os.toLowerCase() })
        expect(scope).not.toHaveProperty('operating_system_version')
        expect(row.version_branch).toBeNull()
      } else {
        expect(row.version_branch).toBe(current)
      }
    })
  })
  it('records 20 simultaneous questions without dropping tasks and collapses duplicate submissions', async () => {
    const requests = Array.from({ length: 20 }, () => {
      const vendor = `learning-fixture-${randomUUID()}`
      return { question: question(), context: { vendor, operating_system: 'IOS XE' },
        output: { unknown: true, context: { vendor, vendor_slug: vendor,
          operating_system: 'IOS XE', operating_system_slug: 'ios-xe' } } }
    })
    const ids = (await Promise.all(requests.map((input) => queueUnknownKnowledgeDemand(pool,
      'query_network_knowledge',input,input.output)))).filter((id): id is string => !!id)
    try {
      expect(ids).toHaveLength(20)
      expect(new Set(ids).size).toBe(20)
      const repeated = await Promise.all(Array.from({ length: 20 }, () =>
        queueUnknownKnowledgeDemand(pool,'query_network_knowledge',requests[0],requests[0]!.output)))
      expect(new Set(repeated)).toEqual(new Set([ids[0]]))
      const active = await pool.query(`SELECT count(*)::int AS count FROM pipeline_tasks
        WHERE knowledge_demand_id=ANY($1::uuid[]) AND task_type='demand_diagnosis'
          AND status IN ('queued','claimed','running')`,[ids])
      expect(active.rows[0]!.count).toBe(20)
    } finally {
      // This is the one multi-connection test that cannot use the rollback
      // helper. Remove its synthetic targets too: paused fixture targets can
      // otherwise be recovered by another suite's scheduler and defeat its
      // queue/model assertions, depending on Vitest's file order.
      await pool.query('DELETE FROM pipeline_tasks WHERE knowledge_demand_id=ANY($1::uuid[])',[ids])
      const targets=await pool.query('DELETE FROM knowledge_demands WHERE id=ANY($1::uuid[]) RETURNING coverage_target_id',[ids])
      await pool.query('DELETE FROM coverage_targets WHERE id=ANY($1::uuid[])',[targets.rows.map(row=>row.coverage_target_id)])
    }
  })
  it('keeps unknown questions with missing context visible without inventing a device', async () => {
    await transaction(async (db,client) => {
      const id = await queueUnknownKnowledgeDemand(db,'query_network_knowledge', { question: question(), context: {} }, { unknown: true })
      expect(id).toBeTruthy()
      await client.query('SET LOCAL ROLE clideck_mcp_api')
      const progress = await getKnowledgeLearningProgress(db,id!)
      expect(progress).toMatchObject({ status: 'unresolved', needs_context: true, queued_tasks: 0, active_tasks: 0 })
    })
  })
  it('replays an absent vendor exactly like the public query even with a legacy placeholder vendor and diagnostic guesses', async () => {
    await transaction(async (db,client) => {
      await client.query("INSERT INTO vendors(slug,display_name) VALUES ('not-specified','Not Specified') ON CONFLICT (slug) DO NOTHING")
      const diagnosis=demandDiagnosisAgentArtifactSchema.parse({
        failure_class:'missing_knowledge',answer_status:'unknown',
        canonical_context:{vendor:'Cisco',model:'C9300',operating_system:'IOS XE',version:'17.15',runtime_mode:'normal',shell_environment:'IOS CLI'},
        subquestions:[{capability:'rp-filter',label:'RPF mode',status:'missing',explanation:'No applicable answer.',search_terms:['rp_filter']}],
        existing_coverage_summary:'No applicable answer.',missing_capabilities:['rp-filter'],search_expansions:['rp_filter'],
        document_roles:['commands'],recommended_action:'targeted_discovery',reasoning_summary:'Find official inspection guidance.'
      })
      const expected=await resolveNetworkContext(db,{operating_system:'Linux'})
      const replay=await replayDemandCoverage(db,{question:'Identify Linux reverse path filtering mode',tool_name:'query_network_knowledge',
        context:{vendor:'Not specified',vendor_slug:'not-specified',model:null,operating_system:'Linux',version:null,runtime_mode:null,shell_environment:null}},diagnosis)
      expect(replay.context).toMatchObject({vendorId:expected.vendorId,operatingSystemId:expected.operatingSystemId,
        softwareFamilyId:expected.softwareFamilyId,model:null,version:null,runtime_mode:null,shell_environment:null})
      expect(replay.context.vendorId).toBeNull()
    })
  })
  it('keeps deployment smoke requests out of immediate and recovered learning only on direct loopback', async () => {
    await transaction(async (db, client) => {
      await client.query('UPDATE pipeline_settings SET enabled=true WHERE singleton')
      const app = createApiApp({ config, database: db, adminDatabase: db, quarantineDatabase: db,
        logger: createLogger(config), metrics: createMetrics() })
      const scope = { ...context, model: 'C9300-48P', version: '17.15.5' }
      const ask = async (text: string, headers: Record<string,string>, remoteAddress = '127.0.0.1') => {
        const requestId = randomUUID()
        const response = await app.request('/mcp', {
          method: 'POST',
          headers: { host: '127.0.0.1:8787', 'x-request-id': requestId, 'content-type': 'application/json',
            accept: 'application/json, text/event-stream', ...headers },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call',
            params: { name: 'query_network_knowledge', arguments: { question: text, context: scope } } })
        }, { incoming: { socket: { remoteAddress } } })
        expect(response.status).toBe(200)
        const result = (await response.json()).result.structuredContent
        expect(result).toBeDefined()
        return { requestId, result }
      }
      const marker = { 'x-clideck-deploy-smoke': '1' }
      expect(await readFile('ops/scripts/smoke-test.sh', 'utf8')).toContain("--header 'x-clideck-deploy-smoke: 1'")
      const unknown = randomUUID()
      const smoke = await ask(unknown, marker)
      expect(smoke.result.answer_status).toBe('unknown')
      expect(smoke.result.learning.id).toBeUndefined()
      await recoverUnqueuedKnowledgeDemands(db)
      const log = await client.query('SELECT knowledge_demand_id FROM mcp_request_logs WHERE request_id=$1',[smoke.requestId])
      expect(log.rows).toEqual([{ knowledge_demand_id: null }])
      expect((await ask(unknown, {})).result.learning.id).toBeTruthy()
      expect((await ask(randomUUID(), marker, '192.0.2.7')).result.learning.id).toBeTruthy()
      expect((await ask(randomUUID(), { ...marker, 'cf-connecting-ip': '192.0.2.7' })).result.learning.id).toBeTruthy()
      const known = 'show power inline'
      const id = await queueUnknownKnowledgeDemand(db,'query_network_knowledge',{question:known,context:scope},{unknown:true})
      expect(id).toBeTruthy()
      const lookup = await ask(known, marker)
      expect(lookup.result.answers[0].command).toBe(known)
      expect(lookup.result.learning.id).toBeUndefined()
      expect((await client.query('SELECT status FROM knowledge_demands WHERE id=$1',[id])).rows[0].status).not.toBe('published')
      const ordinary = await ask(known, {})
      expect(ordinary.result.answers).toEqual(lookup.result.answers)
      expect(ordinary.result.learning.id).toBe(id)
    })
  })
  it.each(['clideck_mcp_researcher','clideck_mcp_worker'])('recovers a durable intake failure with the actual %s permissions', async (role) => {
    await transaction(async (db,client) => {
      await client.query('UPDATE pipeline_settings SET enabled=true WHERE singleton')
      const request = { question: question(), context }
      const log = await client.query(`INSERT INTO mcp_request_logs
        (request_id,actor_kind,tool_name,request_payload,response_payload,question_preview,response_preview,outcome,duration_ms)
        VALUES ($1,'anonymous','query_network_knowledge',$2,'{"unknown":true}', $3,'unknown','unknown',1) RETURNING id`,
      [randomUUID(),request,request.question])
      await client.query(`SET LOCAL ROLE ${role}`)
      await recoverUnqueuedKnowledgeDemands(db)
      const stored = await client.query('SELECT knowledge_demand_id,learning_recovery_checked_at FROM mcp_request_logs WHERE id=$1',[log.rows[0]!.id])
      expect(stored.rows[0]?.knowledge_demand_id).toBeTruthy()
      expect(stored.rows[0]?.learning_recovery_checked_at).toBeTruthy()
    })
  })
  it('leaves intake recovery outside the scheduler transaction', async () => {
    await transaction(async (db, client) => {
      await client.query('UPDATE pipeline_settings SET enabled=true WHERE singleton')
      const request = { question: question(), context }
      const log = await client.query<{ id: string }>(`INSERT INTO mcp_request_logs
        (request_id,actor_kind,tool_name,request_payload,response_payload,question_preview,response_preview,outcome,duration_ms)
        VALUES ($1,'anonymous','query_network_knowledge',$2,'{"unknown":true}', $3,'unknown','unknown',1) RETURNING id`,
      [randomUUID(), request, request.question])
      await ensurePipelineWork(db)
      const stored = await client.query('SELECT knowledge_demand_id,learning_recovery_checked_at FROM mcp_request_logs WHERE id=$1', [log.rows[0]!.id])
      expect(stored.rows[0]).toEqual({ knowledge_demand_id: null, learning_recovery_checked_at: null })
      await client.query('UPDATE pipeline_settings SET enabled=false WHERE singleton')
      await recoverUnqueuedKnowledgeDemands(db)
      const paused = await client.query('SELECT knowledge_demand_id FROM mcp_request_logs WHERE id=$1', [log.rows[0]!.id])
      expect(paused.rows[0]?.knowledge_demand_id).toBeNull()
      await client.query('UPDATE pipeline_settings SET enabled=true WHERE singleton')
      await recoverUnqueuedKnowledgeDemands(db)
      const resumed = await client.query('SELECT knowledge_demand_id FROM mcp_request_logs WHERE id=$1', [log.rows[0]!.id])
      expect(resumed.rows[0]?.knowledge_demand_id).toBeTruthy()
    })
  })
  it('repairs queued diagnosis without a task and chooses it before background work', async () => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE agent_runs SET status='cancelled',completed_at=now() WHERE status='running'")
      await client.query('DELETE FROM pipeline_model_circuits')
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      const id = await queueUnknownKnowledgeDemand(db,'query_network_knowledge', { question: question(), context }, { unknown: true })
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
      const background = await client.query(`INSERT INTO pipeline_tasks(task_type,stage,priority,dedupe_key,payload)
        VALUES ('fragment_analysis','analyze',200,$1,'{}') RETURNING id`,[randomUUID()])
      await ensurePipelineWork(db)
      const repaired = await client.query("SELECT id FROM pipeline_tasks WHERE knowledge_demand_id=$1 AND task_type='demand_diagnosis' AND status='queued'",[id])
      expect(repaired.rows).toHaveLength(1)
      await client.query('UPDATE pipeline_tasks SET priority=200 WHERE id=$1',[background.rows[0]!.id])
      // Hold the scheduler lock only through this isolated transaction.
      const claim = await claimPipelineTask(db,config,'luna-1','test:urgent',executionProtocolVersion)
      expect(claim['pipeline_task_id']).toBe(repaired.rows[0]!.id)
      await client.query("UPDATE knowledge_demands SET status='processing',last_error_code='AGENT_RUN_TIMEOUT' WHERE id=$1",[id])
      expect(await getKnowledgeLearningProgress(db,id!)).toMatchObject({
        active_tasks:1,last_error_code:'AGENT_RUN_TIMEOUT',message:expect.stringContaining('in progress')
      })
      expect((await client.query('SELECT status FROM pipeline_tasks WHERE id=$1',[background.rows[0]!.id])).rows[0]!.status).toBe('queued')
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE id=$1",[repaired.rows[0]!.id])
      expect(await getKnowledgeLearningProgress(db,id!)).toMatchObject({
        active_tasks:0,message:expect.stringContaining('waiting for recovery')
      })
    })
  })
  it.each([
    { vendor: 'Pure Storage', model: 'FlashArray //X70 R3', operating_system: 'Purity//FA', version: '6.1.14' },
    { ...context, version: '17.15', runtime_mode: 'diagnostic' as const, shell_environment: 'IOS CLI' }
  ])('binds feedback to the original resolved query for %j', async requested => {
    await transaction(async (db,client) => {
      await client.query('SET LOCAL ROLE clideck_mcp_api')
      const input = { question: question(), context: requested, reason: 'The requested operation was not covered.', revision_refs: [randomUUID()] }
      const resolved = publicNetworkContext(await resolveNetworkContext(db,requested))
      const original = await queueUnknownKnowledgeDemand(db,'query_network_knowledge',input,{unknown:true,context:resolved})
      const feedback = await reportKnowledgeGap(db,input)
      expect(feedback?.id).toBe(original)
      const stored = await client.query('SELECT context,demand_count FROM knowledge_demands WHERE id=$1',[original])
      expect(stored.rows[0].context).toMatchObject({
        software_family:resolved.software_family,software_family_slug:resolved.software_family_slug,
        runtime_mode:resolved.runtime_mode,shell_environment:resolved.shell_environment,
        feedback_reason:input.reason,reported_revision_refs:input.revision_refs
      })
      expect(Number(stored.rows[0].demand_count)).toBe(2)
      const active = await client.query("SELECT status FROM pipeline_tasks WHERE knowledge_demand_id=$1 AND task_type='demand_diagnosis' AND status IN ('queued','claimed','running')",[original])
      expect(active.rows).toHaveLength(1)
      const other = await reportKnowledgeGap(db,{...input,context:{...requested,version:'99.0'}})
      expect(other?.id).toBeTruthy()
      expect(other?.id).not.toBe(original)
    })
  })
  it('reopens feedback without quarantining knowledge and deduplicates repeated reports', async () => {
    await transaction(async (db,client) => {
      const input = { question: question(), context, reason: 'The answer covers a different protocol.', revision_refs: [randomUUID()] }
      await client.query('SET LOCAL ROLE clideck_mcp_api')
      const first = await reportKnowledgeGap(db,input)
      const second = await reportKnowledgeGap(db,input)
      expect(first?.id).toBe(second?.id)
      expect(second?.status).toBe('diagnosing')
      const stored = await client.query('SELECT context FROM knowledge_demands WHERE id=$1',[first!.id])
      expect(stored.rows[0]!.context.reported_revision_refs).toEqual(input.revision_refs)
      const tasks = await client.query("SELECT status FROM pipeline_tasks WHERE knowledge_demand_id=$1 AND task_type='demand_diagnosis' AND status IN ('queued','claimed','running')",[first!.id])
      expect(tasks.rows).toHaveLength(1)
    })
  })
  it.each(['background','urgent_discovery','urgent_review','urgent_verification'])('materializes and claims urgent analysis despite future retries and a full %s queue', async (queuedKind) => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('DELETE FROM pipeline_model_circuits')
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      for (let i=0;i<8;i++) {
        const retryId = await queueUnknownKnowledgeDemand(db,'query_network_knowledge',{ question: question(), context },{unknown:true})
        await client.query("UPDATE pipeline_tasks SET available_at=now()+interval '1 hour' WHERE knowledge_demand_id=$1",[retryId])
        if (queuedKind !== 'background') {
          await client.query(`INSERT INTO pipeline_tasks(task_type,stage,dedupe_key,payload,knowledge_demand_id,queue_class)
            VALUES ($3,$4,$1,'{}',$2,'demand')`,[randomUUID(),retryId,
              queuedKind === 'urgent_discovery' ? 'source_discovery' : queuedKind === 'urgent_review' ? 'candidate_deep_review' : 'candidate_verification',
              queuedKind === 'urgent_discovery' ? 'discover' : queuedKind === 'urgent_review' ? 'deep_review' : 'verify'])
        }
        await client.query(`INSERT INTO pipeline_tasks(task_type,stage,dedupe_key,payload)
          VALUES ('fragment_analysis','analyze',$1,'{}')`,[randomUUID()])
      }
      const id = await queueUnknownKnowledgeDemand(db,'query_network_knowledge',{question:question(),context},{unknown:true})
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
      await client.query("UPDATE knowledge_demands SET diagnosis_status='completed',status='processing' WHERE id=$1",[id])
      const source = (await client.query(`INSERT INTO source_candidates(coverage_target_id,canonical_url,document_type,title,status,discovered_by,knowledge_demand_id)
        SELECT coverage_target_id,$2,'command_reference','MACsec fixture','prepared','test',id FROM knowledge_demands WHERE id=$1 RETURNING id`,[id,`https://www.cisco.com/${randomUUID()}`])).rows[0]!
      const text='MACsec interface inspection: show macsec interface.'
      const hash=sha256Label(randomUUID())
      const artifact=(await client.query(`INSERT INTO source_artifacts(source_candidate_id,media_type,byte_size,content_hash,storage_path,status)
        VALUES ($1,'text/plain',$2,$3,'/tmp/urgent-fixture.txt','chunked') RETURNING id`,[source.id,text.length,hash])).rows[0]!
      await client.query(`INSERT INTO source_fragments(source_artifact_id,ordinal,content,content_hash)
        VALUES ($1,0,$2,$3)`,[artifact.id,text,hash])
      await ensurePipelineWork(db)
      const tasks=await client.query("SELECT task_type FROM pipeline_tasks WHERE knowledge_demand_id=$1 AND status='queued'",[id])
      expect(tasks.rows).toContainEqual({task_type:'fragment_analysis'})
      const claim=await claimPipelineTask(db,config,'luna-1',`test:${queuedKind}`,executionProtocolVersion)
      expect(claim['task_type']).toBe('fragment_analysis')
      expect((await client.query('SELECT knowledge_demand_id FROM pipeline_tasks WHERE id=$1',[claim['pipeline_task_id']])).rows[0]!.knowledge_demand_id).toBe(id)
    })
  })
  it.each([0,16])('materializes prepared evidence beyond %i sources waiting for review without analysis fragments', async (emptySources) => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('DELETE FROM active_source_slots')
      await client.query('DELETE FROM pipeline_model_circuits')
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8,max_active_sources=1 WHERE singleton')
      const demands=[]
      for (let i=0;i<2;i++) {
        const id=await queueUnknownKnowledgeDemand(db,'query_network_knowledge',{question:question(),context},{unknown:true})
        demands.push(id!)
        await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
        await client.query("UPDATE knowledge_demands SET status='processing',diagnosis_status='completed',first_seen_at=now()-$2::interval WHERE id=$1",[id,i===0?'2 days':'1 day'])
      }
      async function source(demandId:string|null,status:string) {
        return (await client.query(`INSERT INTO source_candidates(canonical_url,document_type,title,status,discovered_by,knowledge_demand_id)
          VALUES ($1,'command_reference','Prepared evidence fixture',$2,'test',$3) RETURNING id`,
          [`https://www.cisco.com/${randomUUID()}`,status,demandId])).rows[0]!.id as string
      }
      async function fragment(sourceId:string) {
        const hash=sha256Label(randomUUID())
        const artifact=(await client.query(`INSERT INTO source_artifacts(source_candidate_id,media_type,byte_size,content_hash,storage_path,status)
          VALUES ($1,'text/plain',64,$2,'/tmp/prepared-evidence-fixture.txt','chunked') RETURNING id`,[sourceId,hash])).rows[0]!
        return (await client.query(`INSERT INTO source_fragments(source_artifact_id,ordinal,content,content_hash)
          VALUES ($1,0,'Inspect MACsec interface read-only.',$2) RETURNING id`,[artifact.id,hash])).rows[0]!.id as string
      }
      // Keep the only ordinary source lane busy with an existing reservation;
      // urgent evidence must be found independently of those source lanes.
      const busy=await source(null,'analyzing')
      const reserved=await fragment(busy)
      const future=(await client.query(`INSERT INTO pipeline_tasks(task_type,stage,dedupe_key,payload,source_candidate_id,available_at)
        VALUES ('fragment_analysis','analyze',$1,'{}',$2,now()+interval '1 hour') RETURNING id`,[randomUUID(),busy])).rows[0]!
      await client.query("UPDATE source_fragments SET status='reserved',reservation_task_id=$2 WHERE id=$1",[reserved,future.id])
      await client.query('INSERT INTO active_source_slots(slot_number,source_candidate_id) VALUES (1,$1)',[busy])
      const reviews=[]
      for (let i=0;i<emptySources;i++) {
        const empty=await source(demands[0]!,'verifying')
        const origin=(await client.query(`INSERT INTO pipeline_tasks(task_type,stage,status,dedupe_key,payload,source_candidate_id)
          VALUES ('fragment_analysis','analyze','completed',$1,'{}',$2) RETURNING id`,[randomUUID(),empty])).rows[0]!
        const candidate=(await client.query(`INSERT INTO knowledge_candidates
          (pipeline_task_id,stable_key,payload,content_hash,status,dangerous,confidence,quality_score,fidelity_status)
          VALUES ($1,$2,'{}',$3,'deep_review',false,.98,.98,'passed') RETURNING id`,
          [origin.id,`fixture.prepared.${randomUUID()}`,sha256Label(randomUUID())])).rows[0]!
        reviews.push(candidate.id)
      }
      const ready=await source(demands[1]!,'prepared')
      const evidence=await fragment(ready)
      await ensurePipelineWork(db)
      const tasks=(await client.query(`SELECT id FROM pipeline_tasks WHERE source_candidate_id=$1
        AND task_type='fragment_analysis' AND status='queued'`,[ready])).rows
      expect(tasks).toHaveLength(1)
      expect((await client.query('SELECT status,reservation_task_id FROM source_fragments WHERE id=$1',[evidence])).rows[0])
        .toEqual({status:'reserved',reservation_task_id:tasks[0]!.id})
      expect((await client.query("SELECT count(*)::int count FROM knowledge_candidates WHERE id=ANY($1::uuid[]) AND status='deep_review'",[reviews])).rows[0]!.count).toBe(emptySources)
      expect((await client.query('SELECT reservation_task_id FROM source_fragments WHERE id=$1',[reserved])).rows[0]!.reservation_task_id).toBe(future.id)
    })
  })
  it.each([
    [null,0,16],['continuation_required',1,8],['targeted_retry',2,4],['continuation_required',9,1]
  ] as const)('keeps relevant evidence and prior keys first and narrows %s after %i attempts', async (disposition,attempts,size) => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('DELETE FROM pipeline_model_circuits')
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      const id=await queueUnknownKnowledgeDemand(db,'query_network_knowledge',{question:question(),context},{unknown:true})
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
      await client.query("UPDATE knowledge_demands SET status='processing',diagnosis_status='completed' WHERE id=$1",[id])
      const source=(await client.query(`INSERT INTO source_candidates(coverage_target_id,canonical_url,document_type,title,status,discovered_by,knowledge_demand_id)
        SELECT coverage_target_id,$2,'command_reference','MACsec history fixture','prepared','test',id FROM knowledge_demands WHERE id=$1 RETURNING id`,[id,`https://www.cisco.com/${randomUUID()}`])).rows[0]!
      const artifact=(await client.query(`INSERT INTO source_artifacts(source_candidate_id,media_type,byte_size,content_hash,storage_path,status)
        VALUES ($1,'text/plain',1024,$2,'/tmp/fragment-history-fixture.txt','chunked') RETURNING id`,[source.id,sha256Label(randomUUID())])).rows[0]!
      let relevantId=''
      for (let ordinal=0;ordinal<32;ordinal++) {
        const fragment=(await client.query(`INSERT INTO source_fragments(source_artifact_id,ordinal,section_title,content,content_hash)
          VALUES ($1,$2,$3,$4,$5) RETURNING id`,[artifact.id,ordinal,ordinal===31?'MACsec inspection':'Background reference',
          ordinal===31?'Inspect MACsec interface using show macsec interface.':'Background command reference.',sha256Label(randomUUID())])).rows[0]!
        if (ordinal===31) relevantId=fragment.id
      }
      if (disposition) await client.query(`UPDATE source_fragments SET attempts=$2,disposition=$3,
        disposition_reason=CASE WHEN $3='continuation_required' THEN 'boundary_continuation' ELSE 'targeted_retry' END
        WHERE id=$1`,[relevantId,attempts,disposition])
      const origin=(await client.query(`INSERT INTO pipeline_tasks(task_type,stage,dedupe_key,payload,status,source_candidate_id)
        VALUES ('fragment_analysis','analyze',$1,'{}','completed',$2) RETURNING id`,[randomUUID(),source.id])).rows[0]!
      const keys=[`history.a.${randomUUID()}`,`history.z.${randomUUID()}`]
      for (const [index,key] of keys.entries()) await client.query(`INSERT INTO knowledge_candidates
        (pipeline_task_id,source_fragment_id,stable_key,payload,content_hash,status,dangerous,confidence,quality_score,fidelity_status)
        VALUES ($1,$2,$3,'{}',$4,$5,false,.98,.98,'sampled_out')`,[origin.id,relevantId,key,sha256Label(randomUUID()),index===0?'published':'rejected'])
      await ensurePipelineWork(db)
      // now() is shared by every task inserted in this transaction; a lease
      // tie may choose any batch. Inspect the batch reserving this evidence.
      const payload=(await client.query(`SELECT payload FROM pipeline_tasks
        WHERE knowledge_demand_id=$1 AND task_type='fragment_analysis'
          AND payload->'fragments' @> jsonb_build_array(jsonb_build_object('id',$2::text))`,[id,relevantId])).rows[0]!.payload
      expect(payload.fragments[0]).toMatchObject({id:relevantId,prior_candidate_keys:keys})
      expect(payload.fragments).toHaveLength(size)
    })
  })
  it('requires named DSL evidence for both catalog and duplicate reuse and explains missing project context', async () => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      const input={question:'Script editor rejects legacy DSL operator edge_backup as Unknown operator. Is it retired in favor of switch_recovery?',context:{vendor:randomUUID(),operating_system:'IOS XE'}}
      const id=await queueUnknownKnowledgeDemand(db,'query_network_knowledge',input,{unknown:true})
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
      await client.query("UPDATE knowledge_demands SET status='queued',diagnosis_status='completed' WHERE id=$1",[id])
      const url='https://www.cisco.com/'+randomUUID()
      const source=(await client.query(`INSERT INTO source_candidates(coverage_target_id,canonical_url,document_type,title,status,discovered_by)
        SELECT coverage_target_id,$2,'command_reference','Switch commands','completed','test' FROM knowledge_demands WHERE id=$1 RETURNING id`,
        [id,url])).rows[0]
      const artifact=(await client.query(`INSERT INTO source_artifacts(source_candidate_id,media_type,byte_size,content_hash,storage_path,status)
        VALUES ($1,'text/plain',120,$2,'fixture','chunked') RETURNING id`,[source.id,sha256Label(randomUUID())])).rows[0]
      const addFragment=async(ordinal:number,content:string)=>client.query(`INSERT INTO source_fragments(source_artifact_id,ordinal,content,content_hash,status)
        VALUES ($1,$2,$3,$4,'analyzed')`,[artifact.id,ordinal,content,sha256Label(content)])
      await addFragment(0,'Legacy switch commands and operator privilege levels. Unknown network status.')
      const claim=await claimPipelineTask(db,config,'luna-1','test:dsl',executionProtocolVersion)
      expect(claim['task_type']).toBe('source_discovery')
      const result=await submitSourceDiscovery(db,{
        pipeline_task_id:String(claim['pipeline_task_id']),lease_token:String(claim['lease_token']),
        sources:[{canonical_url:url,document_type:'command_reference',title:'Switch commands'}]
      },'luna-1',async url=>({ok:true as const,finalUrl:url,mediaType:'text/html'}))
      expect(result).toMatchObject({reused_fragments:0})
      await client.query("UPDATE knowledge_demands SET last_error_code='DISCOVERY_EXHAUSTED',next_retry_at=now()-interval '1 hour' WHERE id=$1",[id])
      await client.query('SET LOCAL ROLE clideck_mcp_api')
      const progress=await getKnowledgeLearningProgress(db,id!)
      expect(progress).toMatchObject({needs_context:true,message:expect.stringContaining('operator registry')})
      expect(progress).not.toHaveProperty('question')
      await client.query('RESET ROLE')
      await addFragment(1,'The edge_backup operator is registered in the script editor.')
      await ensurePipelineWork(db)
      expect((await client.query('SELECT fragment_count FROM knowledge_demand_source_attempts WHERE knowledge_demand_id=$1',[id])).rows)
        .toEqual([{fragment_count:1}])
    })
  })
  it('reuses FlashArray boot media and reset evidence ahead of generic API fragments', async () => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      const input = {
        question: 'FlashArray//X70 R3 with CT0 and CT1 on Purity//FA 6.1.14-log4shell-plus. Which read-only CLI commands show data modules and both controller OS boot devices? Identify internal boot media type and customer data held. What vendor-supported factory reset and sanitization steps and evidence cover both boot drives separately from the data drives? Research only.',
        context: {vendor:'Pure Storage',model:'FA-X70R3',operating_system:'Purity//FA',version:'6.1.14-log4shell-plus'}
      }
      const id = await queueUnknownKnowledgeDemand(db,'query_network_knowledge',input,{unknown:true})
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
      await client.query("UPDATE knowledge_demands SET status='queued',diagnosis_status='completed' WHERE id=$1",[id])
      const source=(await client.query(`INSERT INTO source_candidates(coverage_target_id,canonical_url,document_type,title,status,discovered_by)
        SELECT coverage_target_id,$2,'command_reference','FlashArray API','completed','test' FROM knowledge_demands WHERE id=$1 RETURNING id`,
        [id,'https://code.purestorage.com/'+randomUUID()])).rows[0]
      const artifact=(await client.query(`INSERT INTO source_artifacts(source_candidate_id,media_type,byte_size,content_hash,storage_path,status)
        VALUES ($1,'text/plain',120,$2,'fixture','chunked') RETURNING id`,[source.id,sha256Label(randomUUID())])).rows[0]
      const evidence = ['Controller OS boot SSD inventory', 'List factory reset tokens', 'Media sanitization evidence', 'List flash modules']
      const content = [...Array.from({length:32},(_,i)=>`FlashArray and Purity data which both controllers report: page ${i}`), ...evidence]
      await client.query(`INSERT INTO source_fragments(source_artifact_id,ordinal,content,content_hash,status)
        SELECT $1,ordinality-1,body,hash,'analyzed' FROM unnest($2::text[],$3::text[]) WITH ORDINALITY AS x(body,hash,ordinality)`,
        [artifact.id,content,content.map(body=>sha256Label(body))])
      await ensurePipelineWork(db)
      const selected=await client.query("SELECT content FROM source_fragments WHERE source_artifact_id=$1 AND status<>'analyzed' ORDER BY ordinal",[artifact.id])
      expect(selected.rows.map(row=>row.content)).toEqual(evidence)
    })
  })
  it('remembers every selected artifact across repeated reuse of a versioned source', async () => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      const input={question:question(),context:{vendor:randomUUID(),operating_system:'IOS XE'}}
      const id=await queueUnknownKnowledgeDemand(db,'query_network_knowledge',input,{unknown:true})
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
      await client.query("UPDATE knowledge_demands SET status='queued',diagnosis_status='completed' WHERE id=$1",[id])
      const source=(await client.query(`INSERT INTO source_candidates(coverage_target_id,canonical_url,document_type,title,status,discovered_by)
        SELECT coverage_target_id,$2,'command_reference','MACsec','completed','test' FROM knowledge_demands WHERE id=$1 RETURNING id`,
        [id,'https://www.cisco.com/'+randomUUID()])).rows[0]
      const addVersion=async()=>{
        const hash=sha256Label(randomUUID())
        const artifact=(await client.query(`INSERT INTO source_artifacts(source_candidate_id,media_type,byte_size,content_hash,storage_path,status)
          VALUES ($1,'text/plain',120,$2,'fixture','chunked') RETURNING id`,[source.id,hash])).rows[0]
        await client.query(`INSERT INTO source_fragments(source_artifact_id,ordinal,content,content_hash,status,attempts)
          VALUES ($1,0,$2,$3,'failed',10)`,[artifact.id,input.question,sha256Label(input.question)])
        return hash
      }
      const original=await addVersion()
      await client.query(`INSERT INTO knowledge_demand_source_attempts(knowledge_demand_id,source_candidate_id,source_content_hash,fragment_count)
        VALUES ($1,$2,$3,1)`,[id,source.id,original])
      const first=await addVersion()
      const second=await addVersion()
      const reused=async()=>{
        await ensurePipelineWork(db)
        const rows=await client.query(`SELECT a.content_hash FROM source_fragments f JOIN source_artifacts a ON a.id=f.source_artifact_id
          WHERE a.source_candidate_id=$1 AND f.attempts<10`,[source.id])
        return rows.rows.map(row=>row.content_hash).sort()
      }
      const finish=async()=>{
        await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1 AND status='queued'",[id])
        await client.query("DELETE FROM active_source_slots WHERE source_candidate_id=$1",[source.id])
        await client.query(`UPDATE source_fragments SET status='failed',reservation_task_id=NULL,attempts=10
          WHERE source_artifact_id IN (SELECT id FROM source_artifacts WHERE source_candidate_id=$1)`,[source.id])
        await client.query("UPDATE source_candidates SET status='completed_with_exceptions' WHERE id=$1",[source.id])
        await client.query("UPDATE knowledge_demands SET status='queued',next_retry_at=now() WHERE id=$1",[id])
      }
      expect(await reused()).toEqual([first,second].sort())
      await finish()
      const changed=await addVersion()
      expect(await reused()).toEqual([changed])
      await finish()
      expect(await reused()).toEqual([])
      expect((await client.query("SELECT status FROM knowledge_demands WHERE id=$1",[id])).rows[0].status).toBe('discovering')
    })
  })
  it('reuses the fragment without restarting exhausted reviews of unchanged non-operational payloads', async () => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      const input={question:question(),context:{vendor:randomUUID(),operating_system:'IOS XE'}}
      const id=await queueUnknownKnowledgeDemand(db,'query_network_knowledge',input,{unknown:true})
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
      await client.query("UPDATE knowledge_demands SET status='queued',diagnosis_status='completed' WHERE id=$1",[id])
      const source=(await client.query(`INSERT INTO source_candidates(coverage_target_id,canonical_url,document_type,title,status,discovered_by)
        SELECT coverage_target_id,$2,'command_reference','MACsec','completed','test' FROM knowledge_demands WHERE id=$1 RETURNING id`,
        [id,'https://www.cisco.com/'+randomUUID()])).rows[0]
      const artifact=(await client.query(`INSERT INTO source_artifacts(source_candidate_id,media_type,byte_size,content_hash,storage_path,status)
        VALUES ($1,'text/plain',120,$2,'fixture','chunked') RETURNING id`,[source.id,sha256Label(randomUUID())])).rows[0]
      const hash=sha256Label(input.question)
      const fragment=(await client.query(`INSERT INTO source_fragments(source_artifact_id,ordinal,content,content_hash,status)
        VALUES ($1,0,$2,$3,'analyzed') RETURNING id`,[artifact.id,input.question,hash])).rows[0]
      const origin=(await client.query(`INSERT INTO pipeline_tasks(task_type,stage,dedupe_key,status,source_candidate_id)
        VALUES ('fragment_analysis','analyze',$1,'completed',$2) RETURNING id`,[randomUUID(),source.id])).rows[0]
      for (const variant of ['exhausted','changed','command','procedure','first']) {
        const payload={provenance:[{content_hash:variant==='changed'?sha256Label('old'):hash}],
          command:variant==='command'?'show macsec interface':null,
          procedure:variant==='procedure'?['Inspect the MACsec interface status.']:[]}
        await client.query(`INSERT INTO knowledge_candidates(pipeline_task_id,source_fragment_id,stable_key,payload,content_hash,
          status,dangerous,confidence,quality_score,resolution_attempts,resolution_reason)
          VALUES ($1,$2,$3,$4,$5,'rejected',false,.95,.95,$6,'prior finding')`,
          [origin.id,fragment.id,variant,payload,sha256Label(randomUUID()),variant==='first'?0:2])
      }
      await ensurePipelineWork(db)
      const rows=await client.query(`SELECT stable_key,status,resolution_attempts,resolution_reason FROM knowledge_candidates
        WHERE source_fragment_id=$1 ORDER BY stable_key`,[fragment.id])
      expect(rows.rows.filter(row=>row.status==='rejected')).toEqual([
        {stable_key:'exhausted',status:'rejected',resolution_attempts:2,resolution_reason:'prior finding'}
      ])
      expect(rows.rows.filter(row=>row.status==='deep_review').map(row=>row.stable_key)).toEqual(['changed','command','first','procedure'])
      expect((await client.query(`SELECT fragment_count,candidate_count FROM knowledge_demand_source_attempts
        WHERE knowledge_demand_id=$1 AND source_candidate_id=$2`,[id,source.id])).rows).toEqual([{fragment_count:1,candidate_count:4}])
    })
  })
  it('releases only exhausted discovery owners and waits for a real repeat before searching again', async () => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      const input={question:question(),context:{vendor:randomUUID(),operating_system:'IOS XE'}}
      const id=await queueUnknownKnowledgeDemand(db,'query_network_knowledge',input,{unknown:true})
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
      await client.query("UPDATE knowledge_demands SET status='queued',diagnosis_status='completed',replay_status='partial' WHERE id=$1",[id])
      await ensurePipelineWork(db)
      const state=async()=> (await client.query('SELECT status,discovery_task_id,last_error_code,replay_status FROM knowledge_demands WHERE id=$1',[id])).rows[0]
      const task=(await state()).discovery_task_id
      expect(task).toBeTruthy()
      await client.query(`UPDATE pipeline_tasks SET status='running',attempts=4,lease_until=now()-interval '1 minute',
        claim_owner='pipeline-executor-01' WHERE id=$1`,[task])
      await ensurePipelineWork(db)
      expect(await state()).toMatchObject({status:'discovering',discovery_task_id:task})
      await client.query(`UPDATE pipeline_tasks SET status='running',attempts=5,lease_until=now()-interval '1 minute',
        claim_owner='pipeline-executor-01' WHERE id=$1`,[task])
      await ensurePipelineWork(db)
      await ensurePipelineWork(db)
      expect(await state()).toEqual({status:'unresolved',discovery_task_id:null,last_error_code:'DISCOVERY_LEASE_EXHAUSTED',replay_status:'partial'})
      await client.query('SET LOCAL ROLE clideck_mcp_api')
      expect(await getKnowledgeLearningProgress(db,id!)).toMatchObject({status:'unresolved',active_tasks:0,queued_tasks:0,
        message:expect.stringContaining('lease expirations')})
      await client.query('RESET ROLE')
      expect(await queueUnknownKnowledgeDemand(db,'query_network_knowledge',input,{unknown:true})).toBe(id)
      await ensurePipelineWork(db)
      expect((await state()).status).toBe('discovering')
      expect((await state()).discovery_task_id).not.toBe(task)
      // A stale pointer must not invalidate a replacement that already owns the search.
      await client.query('UPDATE knowledge_demands SET discovery_task_id=$2 WHERE id=$1',[id,task])
      await ensurePipelineWork(db)
      expect((await state()).status).toBe('discovering')
      expect((await client.query('SELECT status,failure_code,attempts FROM pipeline_tasks WHERE id=$1',[task])).rows[0])
        .toEqual({status:'failed',failure_code:'LEASE_ATTEMPTS_EXHAUSTED',attempts:5})
    })
  })
  it.each(['repeat','evidence','unrelated source','in-flight repeat','context required','progress'])('bounds empty discovery per demand with %s', async (resume) => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('DELETE FROM pipeline_model_circuits')
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      const input={question:question(),context:{vendor:randomUUID(),operating_system:'IOS XE'}}
      const id=await queueUnknownKnowledgeDemand(db,'query_network_knowledge',input,{unknown:true})
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
      await client.query("UPDATE knowledge_demands SET status='queued',diagnosis_status='completed' WHERE id=$1",[id])
      for (let i=0;i<3;i++) {
        await client.query("UPDATE knowledge_demands SET next_retry_at=now() WHERE id=$1",[id])
        const claim=await claimPipelineTask(db,config,'luna-1','test:discovery',executionProtocolVersion)
        expect(claim['task_type']).toBe('source_discovery')
        expect(claim['payload']).toMatchObject({knowledge_demand:{question:input.question}})
        if (i===2 && resume==='in-flight repeat') {
          expect(await queueUnknownKnowledgeDemand(db,'query_network_knowledge',input,{unknown:true})).toBe(id)
        }
        if (i===2 && resume==='context required') {
          await client.query("UPDATE knowledge_demands SET status='unresolved',last_error_code='CONTEXT_REQUIRED' WHERE id=$1",[id])
        }
        if (i===2 && resume==='progress') {
          await client.query(`UPDATE pipeline_tasks SET result=result || '{"reused_fragments":1}'::jsonb
            WHERE knowledge_demand_id=$1 AND status='completed'`,[id])
        }
        await submitSourceDiscovery(db,{
          pipeline_task_id:String(claim['pipeline_task_id']),lease_token:String(claim['lease_token']),
          sources:[],rejection_reason:'No distinct relevant official document found.'
        },'luna-1')
      }
      await client.query("UPDATE knowledge_demands SET next_retry_at=now()-interval '1 hour' WHERE id=$1",[id])
      await ensurePipelineWork(db)
      const state=async()=> (await client.query('SELECT status,last_error_code FROM knowledge_demands WHERE id=$1',[id])).rows[0]
      if (resume==='context required') {
        expect(await state()).toEqual({status:'unresolved',last_error_code:'CONTEXT_REQUIRED'})
        return
      }
      if (resume==='in-flight repeat' || resume==='progress') {
        expect((await state()).status).toBe('discovering')
        return
      }
      expect(await state()).toEqual({status:'unresolved',last_error_code:'DISCOVERY_EXHAUSTED'})
      if (resume==='repeat') {
        expect(await queueUnknownKnowledgeDemand(db,'query_network_knowledge',input,{unknown:true})).toBe(id)
      } else {
        const source=(await client.query(`INSERT INTO source_candidates(coverage_target_id,canonical_url,document_type,title,status,discovered_by)
          SELECT coverage_target_id,$2,'command_reference','MACsec','completed','test' FROM knowledge_demands WHERE id=$1 RETURNING id`,
          [id,'https://www.cisco.com/'+randomUUID()])).rows[0]
        const artifact=(await client.query(`INSERT INTO source_artifacts(source_candidate_id,media_type,byte_size,content_hash,storage_path,status)
          VALUES ($1,'text/plain',120,$2,'fixture','chunked') RETURNING id`,[source.id,sha256Label(randomUUID())])).rows[0]
        const content=resume==='unrelated source'?'Email troubleshooting':input.question
        await client.query(`INSERT INTO source_fragments(source_artifact_id,ordinal,content,content_hash,status)
          VALUES ($1,0,$2,$3,'analyzed')`,[artifact.id,content,sha256Label(content)])
        if (resume==='unrelated source') {
          await ensurePipelineWork(db)
          await ensurePipelineWork(db)
          expect(await state()).toEqual({status:'unresolved',last_error_code:'DISCOVERY_EXHAUSTED'})
          expect((await client.query("SELECT count(*)::int n FROM pipeline_tasks WHERE knowledge_demand_id=$1 AND task_type='source_discovery' AND status='queued'",[id])).rows[0].n).toBe(0)
          // A real repeat still reopens the request after a fruitless target refresh.
          expect(await queueUnknownKnowledgeDemand(db,'query_network_knowledge',input,{unknown:true})).toBe(id)
          await ensurePipelineWork(db)
          expect((await state()).status).toBe('discovering')
          return
        }
      }
      await ensurePipelineWork(db)
      expect((await state()).status).toBe(resume==='repeat'?'discovering':'processing')
    })
  })
  it('starts a ready user question despite an exhausted topic with a future eligibility date', async () => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('DELETE FROM pipeline_model_circuits')
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      const id = await queueUnknownKnowledgeDemand(db,'query_network_knowledge',{
        question: question(), context: { vendor: `topic-fixture-${randomUUID()}`, operating_system: 'IOS XE' }
      },{unknown:true})
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
      await client.query("UPDATE knowledge_demands SET status='queued',diagnosis_status='completed',next_retry_at=now() WHERE id=$1",[id])
      const topic=(await client.query(`INSERT INTO demand_topics(topic_key,topic_slug,scope,state,next_eligible_at)
        VALUES ($1,'macsec','{}','exhausted',now()+interval '7 days') RETURNING id`,[sha256Label(randomUUID())])).rows[0]!
      await client.query(`INSERT INTO knowledge_demand_topic_memberships(knowledge_demand_id,demand_topic_id)
        VALUES ($1,$2)`,[id,topic.id])
      await ensurePipelineWork(db)
      const work=await client.query("SELECT task_type FROM pipeline_tasks WHERE knowledge_demand_id=$1 AND status='queued'",[id])
      expect(work.rows).toEqual([{task_type:'source_discovery'}])
      expect((await client.query('SELECT state FROM demand_topics WHERE id=$1',[topic.id])).rows[0]!.state).toBe('active')
    })
  })
  it('audits terminal sources using the original run even when a newer run exists', async () => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('DELETE FROM pipeline_model_circuits')
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      // Background queue capacity must not hide a user's terminal-source audit.
      for (let i=0;i<8;i++) await client.query(`INSERT INTO pipeline_tasks(task_type,stage,dedupe_key,payload)
        VALUES ('fragment_analysis','analyze',$1,'{}')`,[randomUUID()])
      const demandId=await queueUnknownKnowledgeDemand(db,'query_network_knowledge',{question:question(),context},{unknown:true})
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[demandId])
      await client.query("UPDATE knowledge_demands SET status='processing',diagnosis_status='completed' WHERE id=$1",[demandId])
      for (let i=0;i<8;i++) await client.query(`INSERT INTO pipeline_tasks(task_type,stage,dedupe_key,payload,knowledge_demand_id,queue_class)
        VALUES ('fragment_analysis','analyze',$1,'{}',$2,'demand')`,[randomUUID(),demandId])
      const target = (await client.query(`INSERT INTO coverage_targets(vendor_slug,operating_system_slug,document_role,status)
        VALUES ('cisco','ios-xe','commands','paused') ON CONFLICT DO NOTHING RETURNING id`)).rows[0]
        ?? (await client.query("SELECT id FROM coverage_targets WHERE vendor_slug='cisco' AND operating_system_slug='ios-xe' LIMIT 1")).rows[0]
      const source = (await client.query(`INSERT INTO source_candidates(coverage_target_id,canonical_url,document_type,title,status,discovered_by)
        VALUES ($1,$2,'command_reference','Terminal fidelity fixture','completed','test') RETURNING id`,[target.id,`https://www.cisco.com/${randomUUID()}`])).rows[0]
      await client.query('UPDATE source_candidates SET knowledge_demand_id=$1 WHERE id=$2',[demandId,source.id])
      const run = (await client.query(`INSERT INTO source_processing_runs(source_candidate_id,processing_version,status)
        VALUES ($1,'test-v1','completed') RETURNING id`,[source.id])).rows[0]
      await client.query(`INSERT INTO source_processing_runs(source_candidate_id,processing_version,status)
        VALUES ($1,'test-v2','extracting')`,[source.id])
      const task = (await client.query(`INSERT INTO pipeline_tasks(task_type,stage,dedupe_key,payload,status,source_candidate_id,processing_run_id)
        VALUES ('fragment_analysis','analyze',$1,'{}','completed',$2,$3) RETURNING id`,[randomUUID(),source.id,run.id])).rows[0]
      await client.query(`INSERT INTO agent_runs(pipeline_task_id,model,reasoning_effort,status,started_at,completed_at)
        VALUES ($1,'gpt-5.6-luna','low','completed',now()-interval '5 minutes',now()),
               ($1,'gpt-6-luna','medium','completed',now()+interval '1 second',now())`,[task.id])
      const candidate = (await client.query(`INSERT INTO knowledge_candidates(pipeline_task_id,stable_key,payload,content_hash,status,dangerous,confidence,quality_score,processing_run_id)
        VALUES ($1,$2,'{}',$3,'verified',false,.98,.98,$4) RETURNING id`,[task.id,`test.${randomUUID()}`,sha256Label(randomUUID()),run.id])).rows[0]
      await ensurePipelineWork(db)
      const queued = await client.query(`SELECT task.payload,task.processing_run_id FROM pipeline_tasks task
        JOIN knowledge_candidates candidate ON candidate.fidelity_task_id=task.id WHERE candidate.id=$1`,[candidate.id])
      expect(queued.rows[0]?.processing_run_id).toBe(run.id)
      expect(queued.rows[0]?.payload.audit_mode).toBe('fidelity')
      expect(queued.rows[0]?.payload.quality_extraction_model).toBe('gpt-5.6-luna')
      expect(queued.rows[0]?.payload.quality_extraction_reasoning_effort).toBe('low')
      expect((await client.query('SELECT status FROM source_candidates WHERE id=$1',[source.id])).rows[0]!.status).toBe('completed')
    })
  })
  it('leases the latest diagnosis and failed discovery history even for an old queued payload', async () => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('DELETE FROM pipeline_model_circuits')
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      const id=await queueUnknownKnowledgeDemand(db,'query_network_knowledge',{question:question(),context},{unknown:true})
      const diagnosisTask=(await client.query("UPDATE pipeline_tasks SET status='completed' WHERE knowledge_demand_id=$1 RETURNING id",[id])).rows[0]!
      await client.query(`INSERT INTO knowledge_demand_diagnostics
        (knowledge_demand_id,pipeline_task_id,status,missing_capabilities,search_expansions,replay_result,artifact_hash)
        VALUES ($1,$2,'completed',ARRAY['macsec-rekey'],ARRAY['MACsec rekey diagnostics'],'{"answer_status":"partial"}',$3)`,
        [id,diagnosisTask.id,sha256Label(randomUUID())])
      await client.query("UPDATE knowledge_demands SET status='discovering',diagnosis_status='completed' WHERE id=$1",[id])
      const previous={inserted_sources:0,duplicate_sources:3,searched_source_urls:['https://www.cisco.com/already-tried']}
      await client.query(`INSERT INTO pipeline_tasks(task_type,stage,dedupe_key,payload,status,knowledge_demand_id,result,completed_at)
        VALUES ('source_discovery','discover',$1,'{}','completed',$2,$3,now()-interval '1 minute')`,[randomUUID(),id,previous])
      const task=(await client.query(`INSERT INTO pipeline_tasks(task_type,stage,dedupe_key,payload,knowledge_demand_id,coverage_target_id,queue_class)
        SELECT 'source_discovery','discover',$2,'{}',id,coverage_target_id,'demand' FROM knowledge_demands WHERE id=$1 RETURNING id`,[id,randomUUID()])).rows[0]!
      const claim=await claimPipelineTask(db,config,'luna-1','test:diagnosis',executionProtocolVersion)
      expect(claim['pipeline_task_id']).toBe(task.id)
      expect(claim['payload']).toMatchObject({knowledge_demand:{
        diagnosis:{missing_capabilities:['macsec-rekey'],search_expansions:['MACsec rekey diagnostics'],replay_result:{answer_status:'partial'}},
        previous_discovery_attempts:[previous]
      }})
      expect((await client.query('SELECT payload FROM pipeline_tasks WHERE id=$1',[task.id])).rows[0]!.payload).toEqual({})
    })
  })
  it('resumes an older failed run with ready evidence ahead of a newer auditing run', async () => {
    await transaction(async (db,client) => {
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE status IN ('queued','claimed','running')")
      await client.query("UPDATE knowledge_demands SET status='published'")
      await client.query('DELETE FROM pipeline_model_circuits')
      await client.query('UPDATE pipeline_settings SET enabled=true,max_concurrent_ai_runs=8 WHERE singleton')
      const id=await queueUnknownKnowledgeDemand(db,'query_network_knowledge',{question:question(),context},{unknown:true})
      await client.query("UPDATE pipeline_tasks SET status='cancelled' WHERE knowledge_demand_id=$1",[id])
      await client.query("UPDATE knowledge_demands SET status='processing',diagnosis_status='completed' WHERE id=$1",[id])
      const source=(await client.query(`INSERT INTO source_candidates(coverage_target_id,canonical_url,document_type,title,status,discovered_by,knowledge_demand_id)
        SELECT coverage_target_id,$2,'command_reference','MACsec run recovery','analyzing','test',id FROM knowledge_demands WHERE id=$1 RETURNING id`,[id,`https://www.cisco.com/${randomUUID()}`])).rows[0]!
      const older=(await client.query(`INSERT INTO source_processing_runs(source_candidate_id,processing_version,status,created_at)
        VALUES ($1,'old-v1','failed',now()-interval '1 day') RETURNING id`,[source.id])).rows[0]!
      await client.query(`INSERT INTO source_processing_runs(source_candidate_id,processing_version,status)
        VALUES ($1,'new-v2','auditing')`,[source.id])
      const artifact=(await client.query(`INSERT INTO source_artifacts(source_candidate_id,media_type,byte_size,content_hash,storage_path,status)
        VALUES ($1,'text/plain',100,$2,'/tmp/run-recovery-fixture.txt','chunked') RETURNING id`,[source.id,sha256Label(randomUUID())])).rows[0]!
      const fragment=(await client.query(`INSERT INTO source_fragments(source_artifact_id,processing_run_id,ordinal,content,content_hash,attempts)
        VALUES ($1,$2,0,'Inspect MACsec using show macsec interface.',$3,2) RETURNING id`,[artifact.id,older.id,sha256Label(randomUUID())])).rows[0]!
      await ensurePipelineWork(db)
      const tasks=await client.query(`SELECT id,processing_run_id FROM pipeline_tasks
        WHERE source_candidate_id=$1 AND task_type='fragment_analysis' AND status='queued'`,[source.id])
      expect(tasks.rows).toContainEqual(expect.objectContaining({processing_run_id:older.id}))
      expect((await client.query('SELECT attempts,reservation_task_id,status FROM source_fragments WHERE id=$1',[fragment.id])).rows[0]).toMatchObject({attempts:2,status:'reserved'})
      await client.query("UPDATE pipeline_tasks SET status='completed' WHERE id=$1",[tasks.rows[0]!.id])
      await client.query("UPDATE source_fragments SET status='analyzed',reservation_task_id=NULL WHERE id=$1",[fragment.id])
      await client.query(`INSERT INTO knowledge_candidates
        (pipeline_task_id,source_fragment_id,processing_run_id,stable_key,payload,content_hash,status,dangerous,confidence,quality_score,created_at)
        VALUES ($1,$2,$3,$4,'{}',$5,'analyzed',false,.98,.98,now()-interval '1 minute')`,
        [tasks.rows[0]!.id,fragment.id,older.id,`test.${randomUUID()}`,sha256Label(randomUUID())])
      await ensurePipelineWork(db)
      const verification=await client.query(`SELECT processing_run_id FROM pipeline_tasks
        WHERE source_candidate_id=$1 AND task_type='candidate_verification' AND status='queued'`,[source.id])
      expect(verification.rows).toContainEqual({processing_run_id:older.id})
    })
  })
})
