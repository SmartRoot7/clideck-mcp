import { queueTechnicalAnswer, submitTechnicalArtifact, publishTechnicalAnswer, technicalRequestScope } from './technical-demand.js'
import { randomUUID } from 'node:crypto'

import { z } from 'zod'

import { flashArrayMediaPatterns, namedDslOperators } from '@clideck/domain-network'
import { enforceCoreCandidatePolicy } from '@clideck/domain-kit'

import type { AppConfig } from '../config.js'
import {
  randomUrlToken,
  sha256,
  sha256Label
} from '../crypto.js'
import type { Database, DatabaseClient } from '../db.js'
import { withTransaction, withTransientDatabaseRetry } from '../db.js'
import {
  assertSafePublicSourceUrlSyntax,
  probePublicSourceUrl
} from '../security/url-policy.js'
import { normalizeVendorVersion } from '../version.js'
import {
  fillWeightedAiCapacity,
  type WeightedAiStage
} from './pipeline-scheduler.js'
import {
  fragmentAnalysisEvidenceBudgetBytes,
  maxFragmentAnalysisBatchSize
} from './pipeline-limits.js'
import { getNetworkDomainPack } from './domain-packs.js'
import {
  recordPipelineTransition,
  recordPipelineTransitions
} from './pipeline-transitions.js'
import {
  isRelevantToKnowledgeDemand,
  knowledgeDemandTermPatterns
} from './knowledge-demand-relevance.js'
import { omitNullObjectProperties } from './structured-output.js'
import { candidateRevisionSchema } from './schemas.js'
import {
  demandDiagnosisAgentArtifactSchema,
  diagnosticTopicIdentity,
  replayDemandCoverage
} from './demand-intelligence.js'
import { decomposeNetworkQuestion, normalizeTopicSlug } from './network-intent.js'
import {
  candidateKnowledgeSchema,
  deactivatePublishedCandidates,
  lockCandidateRows
} from './publication.js'
import { enforceKnowledgeRisk } from './risk.js'
import { batchEvidenceUnits, shouldRunQualityCheck } from './pipeline-v2.js'
import { reconcileTerminalProcessingRunsWithClient } from './intake.js'
import { executionProtocolVersion, type ExecutionReasoning } from '@clideck/admin-contracts'
import { capacityLockSql, claimableExecutionSql, clearStaleModelProbes, readExecutionProfiles, fidelityExecutionProfileKey, ensureFidelityExecutionProfile } from './pipeline-execution.js'
import { pipelineExecutorIds } from './pipeline-runtime.js'

const pipelineLeaseSchema = z.object({
  pipeline_task_id: z.string().uuid(),
  lease_token: z.string().min(32).max(128)
})

export const discoverySourceSchema = z.object({
  canonical_url: z.url().startsWith('https://'),
  document_type: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(500),
  document_version: z.string().trim().min(1).max(160).optional(),
  document_date: z.iso.date().optional()
})

const pipelineSourcePayloadSchema = z.object({
  canonical_url: z.url().startsWith('https://'),
  source_ref: z.string().trim().min(1).max(120).optional(),
  source_kind: z.enum([
    'official_web', 'admin_web', 'admin_document', 'pasted_text', 'field_log'
  ]).optional(),
  document_type: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(500),
  document_version: z.string().trim().min(1).max(160).nullable().optional(),
  document_date: z.iso.date().nullable().optional()
})

const discoveryArtifactShape = {
  sources: z.array(discoverySourceSchema).max(25),
  rejection_reason: z.string().trim().min(12).max(1_000).optional()
}
const hasDiscoveryResult = (
  value: z.infer<z.ZodObject<typeof discoveryArtifactShape>>,
) => value.sources.length > 0 || Boolean(value.rejection_reason)

export const discoveryArtifactSchema = z.object(discoveryArtifactShape).refine(
  hasDiscoveryResult,
  'A discovery run must submit a source or an explicit rejection reason.',
)

export const discoverySubmissionSchema = pipelineLeaseSchema.extend(
  discoveryArtifactShape,
).refine(
  (value) => value.sources.length > 0 || Boolean(value.rejection_reason),
  'A discovery run must submit a source or an explicit rejection reason.',
)

export const demandDiagnosisSubmissionSchema = pipelineLeaseSchema.extend({
  diagnosis: demandDiagnosisAgentArtifactSchema
})

export const pipelineCandidatePayloadSchema = candidateRevisionSchema.omit({
  task_id: true,
  lease_token: true
})

const candidateAnalysisCandidateSchema = z.object({
  fragment_id: z.string().uuid(),
  candidate: pipelineCandidatePayloadSchema
})
const candidateAnalysisRejectionSchema = z.object({
  fragment_id: z.string().uuid(),
  reason: z.string().trim().min(8).max(500)
})
const candidateAnalysisDispositionSchema = z.object({
  fragment_id: z.string().uuid(),
  disposition: z.enum([
    'non_knowledge', 'continuation_required', 'targeted_retry'
  ]),
  reason: z.enum([
    'navigation_or_toc', 'legal_or_copyright', 'part_inventory',
    'physical_installation', 'general_safety', 'other_non_operational',
    'boundary_continuation', 'targeted_retry'
  ]),
  detail: z.string().trim().min(1).max(500).optional()
})

const candidateAnalysisArtifactShape = {
  candidates: z.array(candidateAnalysisCandidateSchema).max(200),
  rejected_fragments: z.array(candidateAnalysisRejectionSchema)
    .max(50).default([]),
  fragment_dispositions: z.array(candidateAnalysisDispositionSchema)
    .max(50).optional()
}
const requireHandledAnalysisArtifact = (
  value: z.infer<z.ZodObject<typeof candidateAnalysisArtifactShape>>,
  context: z.RefinementCtx,
) => {
  const handled = new Set([
    ...value.candidates.map((entry) => entry.fragment_id),
    ...value.rejected_fragments.map((entry) => entry.fragment_id),
    ...(value.fragment_dispositions ?? []).map((entry) => entry.fragment_id)
  ])
  const candidateIds = new Set(value.candidates.map((entry) => entry.fragment_id))
  const rejectedIds = new Set(value.rejected_fragments.map((entry) => entry.fragment_id))
  const dispositions = new Map(
    (value.fragment_dispositions ?? []).map((entry) => [entry.fragment_id, entry]),
  )
  for (const fragmentId of handled) {
    const disposition = dispositions.get(fragmentId)
    if (rejectedIds.has(fragmentId) && (candidateIds.has(fragmentId) || disposition)) {
      context.addIssue({
        code: 'custom',
        message: `Rejected fragment ${fragmentId} cannot also contain knowledge.`
      })
    }
    if (candidateIds.has(fragmentId) && disposition?.disposition === 'non_knowledge') {
      context.addIssue({
        code: 'custom',
        message: `Knowledge fragment ${fragmentId} cannot be non-knowledge.`
      })
    }
  }
  if (handled.size === 0) {
    context.addIssue({
      code: 'custom',
      message:
        'Every analysis run must create a candidate or explicitly reject a fragment.'
    })
  }
}

export const candidateAnalysisArtifactSchema = z.object(
  candidateAnalysisArtifactShape,
).superRefine(requireHandledAnalysisArtifact)

const stableKeyPattern = /^[a-z0-9][a-z0-9._-]{2,159}$/

function normalizeStableKey(value: string): string {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[^a-z0-9]+/, '')
    .replace(/[._-]{2,}/g, '-')
    .replace(/[._-]+$/, '')
    .slice(0, 160)
    .replace(/[._-]+$/, '')

  return stableKeyPattern.test(normalized) ? normalized : value
}

export function normalizeCandidateAnalysisStableKeys(
  unparsedArtifact: unknown,
): unknown {
  if (
    !unparsedArtifact ||
    typeof unparsedArtifact !== 'object' ||
    Array.isArray(unparsedArtifact)
  ) {
    return unparsedArtifact
  }

  const artifact = unparsedArtifact as Record<string, unknown>
  if (!Array.isArray(artifact['candidates'])) return unparsedArtifact

  return {
    ...artifact,
    candidates: artifact['candidates'].map((entry) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return entry
      }
      const candidateEntry = entry as Record<string, unknown>
      const candidate = candidateEntry['candidate']
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
        return entry
      }
      const candidateRecord = candidate as Record<string, unknown>
      const stableKey = candidateRecord['stable_key']
      if (typeof stableKey !== 'string') return entry

      return {
        ...candidateEntry,
        candidate: {
          ...candidateRecord,
          stable_key: normalizeStableKey(stableKey)
        }
      }
    })
  }
}

export function normalizeCandidateAnalysisOptionalFields(
  unparsedArtifact: unknown,
): unknown {
  if (
    !unparsedArtifact ||
    typeof unparsedArtifact !== 'object' ||
    Array.isArray(unparsedArtifact)
  ) {
    return unparsedArtifact
  }

  const artifact = unparsedArtifact as Record<string, unknown>
  if (!Array.isArray(artifact['candidates'])) return unparsedArtifact

  return {
    ...artifact,
    candidates: artifact['candidates'].map((entry) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return entry
      }
      const candidateEntry = entry as Record<string, unknown>
      const candidate = candidateEntry['candidate']
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
        return entry
      }
      const candidateRecord = candidate as Record<string, unknown>
      const cliMode = candidateRecord['cli_mode']
      const normalizedCandidate = { ...candidateRecord }
      if (typeof cliMode === 'string') {
        const compactCliMode = cliMode.replace(/\s+/g, ' ').trim()
        if (compactCliMode.length === 0 || compactCliMode.length > 120) {
          delete normalizedCandidate['cli_mode']
        } else {
          normalizedCandidate['cli_mode'] = compactCliMode
        }
      }
      const capabilitySlug = candidateRecord['capability_slug']
      if (typeof capabilitySlug === 'string') {
        const normalizedCapability = capabilitySlug
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 63)
          .replace(/-+$/g, '')
        if (/^[a-z][a-z0-9-]{1,62}$/.test(normalizedCapability)) {
          normalizedCandidate['capability_slug'] = normalizedCapability
        } else {
          delete normalizedCandidate['capability_slug']
        }
      }
      return {
        ...candidateEntry,
        candidate: normalizedCandidate
      }
    })
  }
}

export function materializeCandidateAnalysisArtifact(
  unparsedArtifact: unknown,
  unparsedFragments: unknown,
): z.infer<typeof candidateAnalysisArtifactSchema> {
  const fragments = Array.isArray(unparsedFragments)
    ? unparsedFragments.flatMap((fragment) => {
      if (!fragment || typeof fragment !== 'object' || Array.isArray(fragment)) {
        return []
      }
      const id = (fragment as Record<string, unknown>)['id']
      return typeof id === 'string' && z.uuid().safeParse(id).success
        ? [id]
        : []
    })
    : []
  const allowedFragmentIds = new Set(fragments)
  const normalized = omitNullObjectProperties(
    bindCandidateAnalysisProvenanceHashes(
      normalizeCandidateAnalysisOptionalFields(
        normalizeCandidateAnalysisStableKeys(unparsedArtifact),
      ),
      unparsedFragments,
    ),
  ) as Record<string, unknown>

  const candidates = (Array.isArray(normalized['candidates'])
    ? normalized['candidates']
    : []).flatMap((candidate) => {
      const parsed = candidateAnalysisCandidateSchema.safeParse(candidate)
      return parsed.success && allowedFragmentIds.has(parsed.data.fragment_id)
        ? [parsed.data]
        : []
    })
  const candidateFragmentIds = new Set(
    candidates.map((candidate) => candidate.fragment_id),
  )
  const rejectedFragments = (Array.isArray(normalized['rejected_fragments'])
    ? normalized['rejected_fragments']
    : []).flatMap((rejection) => {
      const parsed = candidateAnalysisRejectionSchema.safeParse(rejection)
      return parsed.success &&
          allowedFragmentIds.has(parsed.data.fragment_id) &&
          !candidateFragmentIds.has(parsed.data.fragment_id)
        ? [parsed.data]
        : []
    })
  const rejectedFragmentIds = new Set(
    rejectedFragments.map((rejection) => rejection.fragment_id),
  )
  const dispositions = new Map<string, z.infer<
    typeof candidateAnalysisDispositionSchema
  >>()
  for (const disposition of Array.isArray(normalized['fragment_dispositions'])
    ? normalized['fragment_dispositions']
    : []) {
    const parsed = candidateAnalysisDispositionSchema.safeParse(disposition)
    if (!parsed.success ||
        !allowedFragmentIds.has(parsed.data.fragment_id) ||
        rejectedFragmentIds.has(parsed.data.fragment_id) ||
        (
          candidateFragmentIds.has(parsed.data.fragment_id) &&
          parsed.data.disposition === 'non_knowledge'
        )) {
      continue
    }
    dispositions.set(parsed.data.fragment_id, parsed.data)
  }
  const handledFragmentIds = new Set([
    ...candidateFragmentIds,
    ...rejectedFragmentIds,
    ...dispositions.keys(),
  ])
  for (const fragmentId of allowedFragmentIds) {
    if (handledFragmentIds.has(fragmentId)) continue
    dispositions.set(fragmentId, {
      fragment_id: fragmentId,
      disposition: 'targeted_retry',
      reason: 'targeted_retry',
      detail:
        'One or more AI records failed validation; retry this fragment in a smaller batch.'
    })
  }

  return candidateAnalysisArtifactSchema.parse({
    candidates,
    rejected_fragments: rejectedFragments,
    fragment_dispositions: [...dispositions.values()]
  })
}

export function bindCandidateAnalysisProvenanceHashes(
  unparsedArtifact: unknown,
  unparsedFragments: unknown,
): unknown {
  if (
    !unparsedArtifact ||
    typeof unparsedArtifact !== 'object' ||
    Array.isArray(unparsedArtifact) ||
    !Array.isArray(unparsedFragments)
  ) {
    return unparsedArtifact
  }

  const fragmentHashes = new Map<string, string>()
  for (const fragment of unparsedFragments) {
    if (!fragment || typeof fragment !== 'object' || Array.isArray(fragment)) {
      continue
    }
    const record = fragment as Record<string, unknown>
    if (
      typeof record['id'] === 'string' &&
      typeof record['content_hash'] === 'string' &&
      /^sha256:[0-9a-f]{64}$/.test(record['content_hash'])
    ) {
      fragmentHashes.set(record['id'], record['content_hash'])
    }
  }

  const artifact = unparsedArtifact as Record<string, unknown>
  if (!Array.isArray(artifact['candidates'])) return unparsedArtifact

  return {
    ...artifact,
    candidates: artifact['candidates'].map((entry) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return entry
      }
      const candidateEntry = entry as Record<string, unknown>
      const trustedHash = typeof candidateEntry['fragment_id'] === 'string'
        ? fragmentHashes.get(candidateEntry['fragment_id'])
        : undefined
      const candidate = candidateEntry['candidate']
      if (
        !trustedHash ||
        !candidate ||
        typeof candidate !== 'object' ||
        Array.isArray(candidate)
      ) {
        return entry
      }
      const candidateRecord = candidate as Record<string, unknown>
      if (!Array.isArray(candidateRecord['provenance'])) return entry

      return {
        ...candidateEntry,
        candidate: {
          ...candidateRecord,
          provenance: candidateRecord['provenance'].map((source) =>
            source && typeof source === 'object' && !Array.isArray(source)
              ? {
                  ...(source as Record<string, unknown>),
                  content_hash: trustedHash
                }
              : source,
          )
        }
      }
    })
  }
}

export const candidateAnalysisSubmissionSchema = pipelineLeaseSchema.extend(
  candidateAnalysisArtifactShape,
).superRefine(requireHandledAnalysisArtifact)

const candidateVerificationDecisionShape = {
  decision: z.enum([
    'verified',
    'rejected',
    'conflict',
    'deep_review'
  ]),
  confidence: z.number().min(0).max(1),
  quality_score: z.number().min(0).max(1),
  findings: z.array(
    z.string().trim().min(1).max(1_000),
  ).max(30).default([])
}

const candidateVerificationArtifactShape = {
  decisions: z.array(z.object({
    candidate_id: z.string().uuid(),
    ...candidateVerificationDecisionShape
  })).min(1).max(100)
}

export const candidateVerificationArtifactSchema = z.object(
  candidateVerificationArtifactShape,
)

export const candidateVerificationSubmissionSchema =
  pipelineLeaseSchema.extend(candidateVerificationArtifactShape)

const candidateVerificationAgentDecisionSchema = z.object({
  candidate_index: z.number().int().min(0).max(99),
  ...candidateVerificationDecisionShape
})

export const candidateVerificationAgentArtifactSchema = z.object({
  decisions: z.array(candidateVerificationAgentDecisionSchema).min(1).max(100)
})

const candidateDeepReviewDecisionShape = {
  decision: z.enum([
    'verified',
    'rejected',
    'conflict',
    'unresolved'
  ]),
  confidence: z.number().min(0).max(1),
  quality_score: z.number().min(0).max(1),
  findings: z.array(z.string().trim().min(1).max(1_000)).max(30)
    .default([])
}

// Deep review may repair the structured claim, but not its source identity or
// evidence. Returning a full candidate for a one-field repair was the largest
// Medium Review response surface and made single-record reviews needlessly
// expensive. The server retains the leased candidate and applies only a
// validated patch before the normal strict Domain Pack and risk checks.
const deepReviewClearableFields = [
  'platform_slug',
  'version_min',
  'version_max',
  'cli_mode',
  'command'
] as const

const candidateDeepReviewRepairPatchSchema = z.object({
  changes: pipelineCandidatePayloadSchema
    .omit({ provenance: true })
    .partial(),
  clear: z.array(z.enum(deepReviewClearableFields)).max(
    deepReviewClearableFields.length,
  ).default([])
}).superRefine((repair, context) => {
  if (Object.keys(repair.changes).length === 0 && repair.clear.length === 0) {
    context.addIssue({
      code: 'custom',
      message: 'A deep-review repair must change or clear at least one field.',
    })
  }
  for (const field of repair.clear) {
    if (repair.changes[field] !== undefined && repair.changes[field] !== null) {
      context.addIssue({
        code: 'custom',
        message: `A deep-review field cannot be changed and cleared: ${field}.`,
      })
    }
  }
})

const candidateDeepReviewRepairShape = candidateDeepReviewRepairPatchSchema
  .nullable()
  .default(null)

const candidateDeepReviewSubmissionDecisionShape = {
  ...candidateDeepReviewDecisionShape,
  repaired_candidate: candidateDeepReviewRepairShape
}

const candidateDeepReviewArtifactShape = {
  decisions: z.array(z.object({
    candidate_id: z.string().uuid(),
    ...candidateDeepReviewSubmissionDecisionShape
  })).min(1).max(20)
}

export const candidateDeepReviewArtifactSchema = z.object(
  candidateDeepReviewArtifactShape,
)

export const candidateDeepReviewSubmissionSchema =
  pipelineLeaseSchema.extend(candidateDeepReviewArtifactShape)

const candidateDeepReviewAgentDecisionSchema = z.object({
  candidate_index: z.number().int().min(0).max(19),
  ...candidateDeepReviewSubmissionDecisionShape
})

export const candidateDeepReviewAgentArtifactSchema = z.object({
  decisions: z.array(candidateDeepReviewAgentDecisionSchema).min(1).max(20)
})

/**
 * Deep Review is allowed to repair a candidate's operational fields, but it
 * never owns source identity or evidence.  Luna occasionally echoes the
 * leased provenance object despite the output contract explicitly prohibiting
 * it.  Do not let an invalid echoed content hash discard an otherwise useful
 * review batch: remove it before validation and restore the authoritative
 * provenance from the leased row in applyDeepReviewRepair().
 */
export function stripUntrustedDeepReviewProvenance(
  unparsedArtifact: unknown,
): unknown {
  if (
    !unparsedArtifact ||
    typeof unparsedArtifact !== 'object' ||
    Array.isArray(unparsedArtifact)
  ) {
    return unparsedArtifact
  }
  const artifact = unparsedArtifact as Record<string, unknown>
  if (!Array.isArray(artifact['decisions'])) return unparsedArtifact
  return {
    ...artifact,
    decisions: artifact['decisions'].map((unparsedDecision) => {
      if (
        !unparsedDecision ||
        typeof unparsedDecision !== 'object' ||
        Array.isArray(unparsedDecision)
      ) {
        return unparsedDecision
      }
      const decision = unparsedDecision as Record<string, unknown>
      const repaired = decision['repaired_candidate']
      if (!repaired || typeof repaired !== 'object' || Array.isArray(repaired)) {
        return decision
      }
      const repair = repaired as Record<string, unknown>
      const changes = repair['changes']
      if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
        return decision
      }
      const { provenance: _untrustedProvenance, ...safeChanges } =
        changes as Record<string, unknown>
      return {
        ...decision,
        repaired_candidate: {
          ...repair,
          changes: safeChanges
        }
      }
    })
  }
}

export function materializeCandidateDeepReviewArtifact(
  unparsedArtifact: unknown,
  candidateIds: string[],
): z.infer<typeof candidateDeepReviewArtifactSchema> {
  const artifact = candidateDeepReviewAgentArtifactSchema.parse(
    normalizeLeasedDecisionIndexes(
      stripUntrustedDeepReviewProvenance(unparsedArtifact),
      candidateIds.length,
      candidateDeepReviewAgentDecisionSchema,
    ),
  )
  return candidateDeepReviewArtifactSchema.parse({
    decisions: artifact.decisions.map((decision) => {
      const { candidate_index: candidateIndex, ...result } = decision
      return {
        candidate_id: candidateIds[candidateIndex],
        ...result
      }
    })
  })
}

export function applyDeepReviewRepair(
  originalCandidate: unknown,
  repairedCandidate: unknown,
): z.infer<typeof pipelineCandidatePayloadSchema> {
  const original = pipelineCandidatePayloadSchema.parse(originalCandidate)
  // Structured-output wires encode optional patch fields as explicit null.
  // Normalize here too, rather than relying on the coordinator, so every
  // server-side caller has identical no-op semantics for null.
  const repair = candidateDeepReviewRepairPatchSchema.parse(
    omitNullObjectProperties(repairedCandidate),
  )
  const changes = Object.fromEntries(
    Object.entries(repair.changes).filter(([, value]) => value !== null),
  )
  const repaired = {
    ...original,
    ...changes
  } as Record<string, unknown>
  for (const field of repair.clear) delete repaired[field]
  return enforceKnowledgeRisk(
    pipelineCandidatePayloadSchema.parse({
      ...repaired,
      provenance: original.provenance
    }),
  )
}

export function materializeCandidateVerificationArtifact(
  unparsedArtifact: unknown,
  candidateIds: string[],
): z.infer<typeof candidateVerificationArtifactSchema> {
  const normalized = normalizeLeasedDecisionIndexes(
    unparsedArtifact,
    candidateIds.length,
    candidateVerificationAgentDecisionSchema,
  )
  const artifact = candidateVerificationAgentArtifactSchema.parse(
    normalized,
  )
  return candidateVerificationArtifactSchema.parse({
    decisions: artifact.decisions.map((decision) => {
      const {
        candidate_index: candidateIndex,
        ...result
      } = decision
      return {
        candidate_id: candidateIds[candidateIndex],
        ...result
      }
    })
  })
}

function normalizeLeasedDecisionIndexes(
  unparsedArtifact: unknown,
  leasedCount: number,
  decisionSchema: z.ZodType<{ candidate_index: number }>,
): unknown {
  if (
    !unparsedArtifact ||
    typeof unparsedArtifact !== 'object' ||
    Array.isArray(unparsedArtifact)
  ) {
    return unparsedArtifact
  }
  const artifact = unparsedArtifact as Record<string, unknown>
  if (!Array.isArray(artifact['decisions'])) return unparsedArtifact
  const indexes = new Set<number>()
  const decisions: unknown[] = []
  for (const value of artifact['decisions']) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue
    const index = (value as Record<string, unknown>)['candidate_index']
    if (
      !Number.isInteger(index) ||
      Number(index) < 0 ||
      Number(index) >= leasedCount
    ) {
      continue
    }
    const parsed = decisionSchema.safeParse(value)
    if (!parsed.success || indexes.has(parsed.data.candidate_index)) continue
    indexes.add(parsed.data.candidate_index)
    decisions.push(parsed.data)
  }
  return { ...artifact, decisions }
}

export const expertResearchArtifactSchema = z.union([
  pipelineCandidatePayloadSchema,
  z.object({
    rejected: z.literal(true),
    reason: z.string().trim().min(12).max(1_000)
  })
])

export const expertResearchStructuredArtifactSchema = z.object({
  outcome: z.enum(['candidate', 'rejected']),
  candidate: pipelineCandidatePayloadSchema.nullable(),
  reason: z.string().trim().min(12).max(1_000).nullable()
}).superRefine((value, context) => {
  if (value.outcome === 'candidate' && !value.candidate) {
    context.addIssue({
      code: 'custom',
      path: ['candidate'],
      message: 'A candidate outcome requires a candidate.'
    })
  }
  if (value.outcome === 'rejected' && !value.reason) {
    context.addIssue({
      code: 'custom',
      path: ['reason'],
      message: 'A rejected outcome requires a reason.'
    })
  }
})

export const pipelineFailureSchema = pipelineLeaseSchema.extend({
  failure_code: z.string().regex(/^[A-Z][A-Z0-9_]{2,63}$/),
  failure_message: z.string().trim().min(8).max(1_000)
})

export const agentRunResultSchema = z.object({
  agent_run_id: z.string().uuid(),
  status: z.enum(['completed', 'failed', 'timed_out', 'cancelled']),
  input_tokens: z.number().int().min(0),
  cached_input_tokens: z.number().int().min(0).default(0),
  output_tokens: z.number().int().min(0),
  reasoning_output_tokens: z.number().int().min(0).default(0),
  duration_ms: z.number().int().min(0),
  error_code: z.string().regex(/^[A-Z][A-Z0-9_]{2,63}$/).optional(),
  process_exit_code: z.number().int().min(-1).max(255).optional(),
  diagnostic_code: z.string()
    .regex(/^[A-Z][A-Z0-9_]{2,63}$/).optional(),
  diagnostic_fingerprint: z.string()
    .regex(/^sha256:[0-9a-f]{64}$/).optional()
})

export const pipelineSystemFailureSchema = z.object({
  failure_code: z.literal('COORDINATOR_REPEATED_FAILURE'),
  failure_message: z.string().trim().min(8).max(1_000)
})

export type PipelineTaskRow = {
  id: string
  task_type:
    | 'expert_research'
    | 'demand_diagnosis'
    | 'technical_answer'
    | 'technical_answer_review'
    | 'technical_answer_publication'
    | 'source_discovery'
    | 'source_acquisition'
    | 'source_conversion'
    | 'source_chunking'
    | 'fragment_analysis'
    | 'candidate_verification'
    | 'candidate_deep_review'
    | 'candidate_publication'
    | 'source_publication'
    | 'source_refresh'
  stage:
    | 'diagnose'
    | 'discover'
    | 'acquire'
    | 'convert'
    | 'chunk'
    | 'analyze'
    | 'verify'
    | 'deep_review'
    | 'publish'
  payload: Record<string, unknown>
  coverage_target_id: string | null
  source_candidate_id: string | null
  expert_task_id: string | null
  knowledge_demand_id: string | null
  processing_run_id?: string | null
  execution_profile?: 'luna' | 'luna_high'
  requested_reasoning_effort?: 'low' | 'medium'
  queue_class?: 'baseline' | 'demand'
  attempts?: number
}

type LeasedKnowledgeDemand = {
  question: string
  tool_name: string
  context: Record<string, unknown>
  excluded_source_urls: string[]
  diagnosis?: Record<string, unknown> | null
  previous_discovery_attempts?: Record<string, unknown>[]
}

/**
 * A demand question is already available to discovery, but source-derived AI
 * tasks are intentionally stored without it. Add it only to the short-lived
 * leased payload so extraction and review can preserve the exact requested
 * technical terms without duplicating user input in every task row.
 */
export function withLeasedKnowledgeDemand(
  payload: Record<string, unknown>,
  demand: LeasedKnowledgeDemand,
): Record<string, unknown> {
  return {
    ...payload,
    knowledge_demand: {
      question: demand.question,
      tool_name: demand.tool_name,
      context: demand.context,
      ...(demand.context['learning_domain_id'] === 'technical-operations'
        ? { requested_context: technicalRequestScope(demand.question, demand.context) }
        : {}),
      excluded_source_urls: demand.excluded_source_urls,
      diagnosis: demand.diagnosis ??
        (payload['knowledge_demand'] as Record<string, unknown> | undefined)?.['diagnosis'] ?? null,
      previous_discovery_attempts: demand.previous_discovery_attempts ?? [],
    },
  }
}

const aiTaskTypes: PipelineTaskRow['task_type'][] = [
  'technical_answer', 'technical_answer_review',
  'expert_research',
  'demand_diagnosis',
  'source_discovery',
  'fragment_analysis',
  'candidate_verification',
  'candidate_deep_review',
  'source_refresh'
]

const mechanicalTaskTypes: PipelineTaskRow['task_type'][] = [
  'technical_answer_publication',
  'source_acquisition',
  'source_conversion',
  'source_chunking',
  'candidate_publication',
  'source_publication'
]

const nonBlockingAiTaskTypes: PipelineTaskRow['task_type'][] = [
  'technical_answer', 'technical_answer_review',
  'demand_diagnosis',
  'fragment_analysis',
  'candidate_verification',
  'candidate_deep_review'
]

const sourceReplacementTaskTypes: PipelineTaskRow['task_type'][] = [
  'source_discovery',
  'source_refresh',
  'source_acquisition',
  'source_conversion',
  'source_chunking'
]

/**
 * An unanswered MCP request is a durable learning goal, not a one-shot AI
 * task.  A technical or structural failure in a source-derived AI pass must
 * leave that goal in processing while the candidate is automatically retried.
 * A terminal source failure instead immediately permits a fresh official
 * discovery attempt, never a 15-minute dead end.
 */
export function demandFailureDisposition(input: {
  hasDemand: boolean
  taskType: PipelineTaskRow['task_type']
  retrying: boolean
}): 'normal' | 'keep_processing' | 'restart_discovery' {
  if (!input.hasDemand) return 'normal'
  if (nonBlockingAiTaskTypes.includes(input.taskType)) {
    return 'keep_processing'
  }
  if (!input.retrying && sourceReplacementTaskTypes.includes(input.taskType)) {
    return 'restart_discovery'
  }
  return 'normal'
}

async function queueDemandDiagnosisWork(
  client: DatabaseClient,
): Promise<boolean> {
  const demand = await client.query<{
    id: string
    question: string
    tool_name: string
    context: Record<string, unknown>
    coverage_target_id: string
    diagnosis_version: string
    domain_id: string
  }>(
    `SELECT id, question, tool_name, context, coverage_target_id,
            diagnosis_version, domain_id
       FROM knowledge_demands demand
      WHERE demand.status <> 'published'
        AND demand.diagnosis_status IN ('pending', 'failed', 'queued', 'running')
        AND demand.coverage_target_id IS NOT NULL
        AND demand.last_error_code IS DISTINCT FROM 'CONTEXT_REQUIRED'
        AND demand.next_retry_at <= now()
        AND NOT EXISTS (
          SELECT 1 FROM pipeline_tasks active
           WHERE active.knowledge_demand_id = demand.id
             AND active.task_type = 'demand_diagnosis'
             AND active.status IN ('queued', 'claimed', 'running')
        )
      ORDER BY demand.priority DESC, demand.first_seen_at
      LIMIT 1
      FOR UPDATE OF demand SKIP LOCKED`,
  )
  const row = demand.rows[0]
  if (!row) return false
  const taskId = await insertTask(client, {
    type: 'demand_diagnosis',
    stage: 'diagnose',
    priority: aiPriorities.demandDiagnosis,
    dedupeKey: `demand:${row.id}:diagnose:${row.diagnosis_version}`,
    coverageTargetId: row.coverage_target_id,
    knowledgeDemandId: row.id,
    reasoningEffort: 'medium',
    queueClass: 'demand',
    payload: {
      diagnosis_version: row.diagnosis_version,
      deterministic_subquestions: row.domain_id==='technical-operations' ? [] : decomposeNetworkQuestion(row.question),
      knowledge_demand: {
        question: row.question,
        tool_name: row.tool_name,
        context: row.context
      }
    }
  })
  if (!taskId) return false
  await client.query(
    `UPDATE knowledge_demands
        SET status = 'diagnosing', diagnosis_status = 'queued',
            diagnosis_task_id = $2, last_error_code = NULL,
            last_seen_at = now()
      WHERE id = $1`,
    [row.id, taskId],
  )
  return true
}

const requiredPipelineModel = 'gpt-5.6-luna'
const fallbackPipelineModel = 'gpt-5.6-terra'
const requiredPipelineReasoning = 'low'
const aiPriorities = {
  expert: 100,
  demandDiagnosis: 170,
  demand: 160,
  deepMedium: 96,
  deepLow: 92,
  verify: 88,
  analyze: 80,
  discover: 50
} as const

// A technical refill must not outrank older ready work for other user gaps.
// Keep diagnosis urgency, but claim historical 165-stage boosts at the demand tier.
const claimPrioritySql = `CASE WHEN queue_class='demand' AND priority=165
  THEN ${aiPriorities.demand} ELSE priority END`

export function boundFragmentAnalysisBatch<
  T extends { content: string; retry_pass?: number }
>(
  fragments: T[],
  maxBytes = fragmentAnalysisEvidenceBudgetBytes,
): T[] {
  const selected: T[] = []
  let selectedBytes = 0
  let batchSize = maxFragmentAnalysisBatchSize
  for (const fragment of fragments) {
    // Respect each retry's smaller batch even when it follows fresh evidence.
    const pass = fragment.retry_pass ?? 0
    const limit = Math.max(1, Math.floor(maxFragmentAnalysisBatchSize / 2 ** pass))
    batchSize = Math.min(batchSize, limit)
    if (selected.length >= batchSize) break
    const fragmentBytes = Buffer.byteLength(fragment.content, 'utf8')
    if (
      selected.length > 0 &&
      selectedBytes + fragmentBytes > maxBytes
    ) {
      break
    }
    selected.push(fragment)
    selectedBytes += fragmentBytes
  }
  return selected
}

export function automaticUnresolvedDisposition(input: {
  reviewPass: 'low' | 'medium'
  dangerous: boolean
  confidence: number
  todayManualExceptions: number
  manualExceptionDailyCap: number
}): 'deep_review' | 'rejected' {
  if (input.reviewPass === 'low') return 'deep_review'
  return 'rejected'
}

/**
 * A smaller Deep Review batch is a quality recovery mechanism, not a generic
 * retry penalty.  An omitted candidate or malformed structured artifact can
 * be caused by an over-large response; a transient Codex/platform failure
 * cannot.  Shrinking for the latter silently turns healthy 10–20-record work
 * into expensive one-record runs without improving the next attempt.
 */
export function shouldReduceDeepReviewBatchOnFailure(
  failureCode: string,
  failureMessage: string,
): boolean {
  if (failureCode !== 'AGENT_ARTIFACT_REJECTED') return false
  return !(
    /\bINTERNAL_ERROR\b|retry later with the same safe inputs/i
      .test(failureMessage) ||
    /repaired_candidate\.provenance(?:\.\d+)?\.content_hash/i
      .test(failureMessage)
  )
}

/**
 * Batch shrinking is only useful when an artifact actually proves the current
 * response is too large. Once a complete, schema-valid pass succeeds at the
 * current size, recover capacity gradually. This prevents an old omitted
 * candidate from pinning an entire source cohort to one-record Luna runs.
 */
export function nextDeepReviewBatchLimitAfterCleanPass(
  currentBatchLimit: number,
  handledRecords: number,
): number {
  const current = Math.min(8, Math.max(1, Math.trunc(currentBatchLimit)))
  if (Math.trunc(handledRecords) < current) return current
  return Math.min(8, current * 2)
}

/**
 * The Codex CLI may exit successfully while emitting a structured
 * `INTERNAL_ERROR` instead of the requested artifact.  This is a temporary
 * platform failure, not a malformed knowledge record; it must use the same
 * circuit-breaker path as a failed Codex process.
 */
export function isRetryableCodexPlatformArtifactFailure(
  failureMessage: string,
): boolean {
  return (
    /\bINTERNAL_ERROR\b[\s\S]{0,240}\b(?:request could not be completed|retry later)\b/i
      .test(failureMessage)
  )
}

/**
 * Slow retries only for a repeating, fingerprinted platform incident. A
 * one-off process failure remains retryable immediately; repeated identical
 * failures increasingly protect the token budget until a single probe proves
 * the platform has recovered.
 */
export function codexCircuitCooldownSeconds(
  matchingFailures: number,
): number {
  if (matchingFailures < 2) return 0
  const escalation = matchingFailures - 2
  return Math.min(300, 30 * (2 ** escalation))
}

const retryableCodexPlatformDiagnosticCodes = [
  'CODEX_PROCESS_FAILED',
  'CODEX_MODEL_UNAVAILABLE',
  'CODEX_RATE_LIMITED',
] as const

type AiCircuitRow = {
  task_type: PipelineTaskRow['task_type']
  reasoning_effort: 'low' | 'medium'
  open_until: string | Date
  probe_executor_id: string | null
}

function isAiTaskType(
  taskType: PipelineTaskRow['task_type'],
): boolean {
  return aiTaskTypes.includes(taskType)
}

async function recordEvent(
  client: DatabaseClient,
  input: {
    taskId?: string | null
    sourceId?: string | null
    stage:
      | PipelineTaskRow['stage']
      | 'system'
    event:
      | 'queued'
      | 'claimed'
      | 'started'
      | 'progress'
      | 'completed'
      | 'failed'
      | 'retried'
      | 'paused'
      | 'resumed'
      | 'skipped'
    message: string
    metadata?: Record<string, unknown>
  },
): Promise<void> {
  await client.query({
    text: `INSERT INTO pipeline_events (
       pipeline_task_id,
       source_candidate_id,
       stage,
       event_type,
       message,
       metadata
     )
     VALUES ($1, $2, $3, $4, left($5, 1000), $6::jsonb)`,
    values: [
      input.taskId ?? null,
      input.sourceId ?? null,
      input.stage,
      input.event,
      input.message,
      JSON.stringify(input.metadata ?? {})
    ],
    query_timeout: 30_000
  })
}

async function recordExecutorHeartbeat(
  client: DatabaseClient,
  executorId: string,
  instanceId: string,
  metadata: Record<string, unknown>,
): Promise<void> {
  await client.query(
    `INSERT INTO worker_heartbeats (
       worker_name, instance_id, heartbeat_at, metadata
     )
     VALUES ($1, $2, now(), $3::jsonb)
     ON CONFLICT (worker_name)
     DO UPDATE SET
       instance_id = excluded.instance_id,
       heartbeat_at = excluded.heartbeat_at,
       metadata = excluded.metadata`,
    [executorId, instanceId, JSON.stringify(metadata)],
  )
}

async function insertTask(
  client: DatabaseClient,
  input: {
    type: PipelineTaskRow['task_type']
    stage: PipelineTaskRow['stage']
    priority: number
    dedupeKey: string
    coverageTargetId?: string | null
    sourceId?: string | null
    expertTaskId?: string | null
    knowledgeDemandId?: string | null
    payload?: Record<string, unknown>
    reasoningEffort?: 'low' | 'medium'
    queueClass?: 'baseline' | 'demand'
    processingRunId?: string | null
  },
): Promise<string | null> {
  const inserted = await client.query<{ id: string }>(
    `INSERT INTO pipeline_tasks (
       task_type,
       stage,
       priority,
       coverage_target_id,
       source_candidate_id,
       expert_task_id,
       knowledge_demand_id,
       processing_run_id,
       dedupe_key,
       payload,
       requested_reasoning_effort,
       queue_class
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12)
     ON CONFLICT (dedupe_key)
       WHERE status IN ('queued', 'claimed', 'running')
     DO NOTHING
     RETURNING id`,
    [
      input.type,
      input.stage,
      input.priority,
      input.coverageTargetId ?? null,
      input.sourceId ?? null,
      input.expertTaskId ?? null,
      input.knowledgeDemandId ?? null,
      input.processingRunId ?? null,
      input.dedupeKey,
      JSON.stringify(input.payload ?? {}),
      input.reasoningEffort ?? 'low',
      input.queueClass ?? (input.knowledgeDemandId ? 'demand' : 'baseline')
    ],
  )
  const taskId = inserted.rows[0]?.id ?? null
  if (taskId) {
    await recordEvent(client, {
      taskId,
      sourceId: input.sourceId ?? null,
      stage: input.stage,
      event: 'queued',
      message: `Queued ${input.type.replaceAll('_', ' ')} work.`
    })
  }
  return taskId
}

// Lease recovery commits independently from queue preparation. A slow or failed
// audit lookup must not roll back released capacity or wait behind its scheduler.
export async function reconcileExpiredPipelineLeases(database: Database): Promise<void> {
  await withTransientDatabaseRetry(() => withTransaction(database, async (client) => {
    const lock = await client.query<{ acquired: boolean }>(
      "SELECT pg_try_advisory_xact_lock(hashtext('clideck-mcp:pipeline-lease-recovery')) AS acquired",
    )
    if (!lock.rows[0]?.acquired) return
    await client.query("SET LOCAL statement_timeout = '9s'")
    await reconcileExpiredLeasesWithClient(client)
  }), 3)
}

async function reconcileExpiredLeasesWithClient(client: DatabaseClient): Promise<void> {
  const expired = await client.query<{
    id: string
    task_type: PipelineTaskRow['task_type']
    stage: PipelineTaskRow['stage']
    source_candidate_id: string | null
    expert_task_id: string | null
    payload: Record<string, unknown>
    processing_run_id: string | null
    attempts: number
    status: string
  }>(
    `WITH expired_tasks AS MATERIALIZED (
       SELECT id FROM pipeline_tasks
        WHERE status IN ('claimed', 'running') AND lease_until <= now()
        ORDER BY lease_until, id
        FOR UPDATE SKIP LOCKED
     )
     UPDATE pipeline_tasks
        SET status = CASE WHEN attempts >= 5 THEN 'failed' ELSE 'queued' END,
            claim_owner = NULL,
            lease_token_hash = NULL,
            lease_until = NULL,
            heartbeat_at = NULL,
            failure_code = CASE
              WHEN attempts >= 5 THEN 'LEASE_ATTEMPTS_EXHAUSTED'
              ELSE NULL
            END,
            failure_message = CASE
              WHEN attempts >= 5 THEN 'Pipeline task lease expired too many times.'
              ELSE NULL
            END,
            completed_at = CASE WHEN attempts >= 5 THEN now() ELSE NULL END,
            updated_at = now()
      WHERE id IN (SELECT id FROM expired_tasks)
      RETURNING
        id,
        task_type,
        stage,
        source_candidate_id,
        expert_task_id,
        payload,
        processing_run_id,
        attempts,
        status`,
  )
  for (const task of expired.rows) {
    const exhausted = task.status === 'failed'
    await client.query(
      `UPDATE agent_runs
          SET status = 'failed',
              error_code = 'LEASE_EXPIRED',
              completed_at = now()
        WHERE pipeline_task_id = $1
          AND status = 'running'`,
      [task.id],
    )
    if (task.task_type === 'fragment_analysis') {
      await client.query(
        `UPDATE source_fragments
            SET status = CASE WHEN $2 THEN 'failed' ELSE 'reserved' END,
                reservation_task_id = CASE WHEN $2 THEN NULL ELSE $1 END,
                updated_at = now()
          WHERE reservation_task_id = $1
            AND status IN ('reserved', 'analyzing')`,
        [task.id, exhausted],
      )
    }
    if (task.task_type === 'candidate_verification' && exhausted) {
      await client.query(
        `UPDATE knowledge_candidates
            SET status = 'deep_review',
                verification_task_id = NULL,
                resolution_code = 'verification_lease_exhausted',
                resolution_reason = 'Standard verification lease attempts were exhausted.',
                next_review_at = now(),
                updated_at = now()
          WHERE verification_task_id = $1
            AND status = 'analyzed'`,
        [task.id],
      )
    }
    if (task.task_type === 'candidate_deep_review') {
      await client.query(
        `UPDATE knowledge_candidates
            SET deep_review_task_id = CASE WHEN $2 THEN NULL ELSE $1 END,
                status = 'deep_review',
                next_review_at = now(),
                resolution_reason = CASE
                  WHEN $2 THEN 'Deep-review lease attempts were exhausted; candidate remains automatically retryable.'
                  ELSE resolution_reason
                END,
                resolution_code = CASE
                  WHEN $2 THEN 'deep_lease_exhausted'
                  ELSE resolution_code
                END,
                deep_review_batch_limit = CASE
                  WHEN $2 THEN greatest(1, deep_review_batch_limit / 2)
                  ELSE deep_review_batch_limit
                END,
                technical_retry_count = CASE
                  WHEN $2 THEN least(20, technical_retry_count + 1)
                  ELSE technical_retry_count
                END,
                last_technical_failure_code = CASE
                  WHEN $2 THEN 'deep_lease_exhausted'
                  ELSE last_technical_failure_code
                END,
                updated_at = now()
          WHERE deep_review_task_id = $1
            AND status = 'deep_review'`,
        [task.id, exhausted],
      )
    }
    if (task.task_type === 'candidate_publication' && exhausted) {
      await client.query(
        `UPDATE knowledge_candidates
            SET publication_task_id = NULL,
                updated_at = now()
          WHERE publication_task_id = $1
            AND status = 'verified'`,
        [task.id],
      )
    }
    if (task.expert_task_id) {
      await client.query(
        `UPDATE expert_tasks
            SET status = CASE WHEN $2 THEN 'failed' ELSE 'queued' END,
                claim_owner = NULL,
                lease_token_hash = NULL,
                lease_until = NULL,
                heartbeat_at = NULL,
                failure_code = CASE
                  WHEN $2 THEN 'LEASE_ATTEMPTS_EXHAUSTED'
                  ELSE NULL
                END,
                failure_message = CASE
                  WHEN $2 THEN 'Expert task lease expired too many times.'
                  ELSE NULL
                END,
                completed_at = CASE WHEN $2 THEN now() ELSE NULL END,
                updated_at = now()
          WHERE id = $1
            AND status IN ('claimed', 'researching')`,
        [task.expert_task_id, exhausted],
      )
    }
    await recordEvent(client, {
      taskId: task.id,
      sourceId: task.source_candidate_id,
      stage: task.stage,
      event: exhausted ? 'failed' : 'retried',
      message:
        exhausted
          ? 'Pipeline lease attempts were exhausted.'
          : 'Expired pipeline lease returned to the queue.'
    })
  }

  const exhaustedRunIds = expired.rows.flatMap((task) =>
    task.status === 'failed' && task.processing_run_id
      ? [task.processing_run_id]
      : [],
  )
  if (exhaustedRunIds.length > 0) {
    await reconcileTerminalProcessingRunsWithClient(
      client,
      [...new Set(exhaustedRunIds)],
    )
  }
}

async function reconcileExpiredAndCompletedWork(
  client: DatabaseClient,
): Promise<void> {
  // A discovery lease can exhaust without reaching either submission or the
  // normal failure handler. The task is then terminal, but older releases left
  // its coverage target in `discovering` forever, outside the scheduler's
  // eligible statuses. Return only genuinely orphaned targets to the queue;
  // an active discovery task remains the authoritative owner.
  await client.query(
    `UPDATE coverage_targets target
        SET status = 'queued',
            next_check_at = now(),
            updated_at = now()
      WHERE target.status = 'discovering'
        AND NOT EXISTS (
          SELECT 1
          FROM pipeline_tasks task
          WHERE task.coverage_target_id = target.id
            AND task.task_type IN ('source_discovery', 'source_refresh')
            AND task.status IN ('queued', 'claimed', 'running')
        )`,
  )

  // Lease expiry bypasses the submission handler. Release the failed owner
  // without giving it a fresh attempt budget or losing newer local evidence.
  await client.query(
    `UPDATE knowledge_demands demand
        SET status = 'unresolved', discovery_task_id = NULL,
            last_error_code = 'DISCOVERY_LEASE_EXHAUSTED',
            next_retry_at = expired.completed_at
       FROM pipeline_tasks expired
      WHERE demand.status = 'discovering'
        AND demand.last_error_code IS DISTINCT FROM 'CONTEXT_REQUIRED'
        AND expired.id = demand.discovery_task_id
        AND expired.knowledge_demand_id = demand.id
        AND expired.task_type = 'source_discovery'
        AND expired.status = 'failed' AND expired.failure_code = 'LEASE_ATTEMPTS_EXHAUSTED'
        AND expired.completed_at IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM pipeline_tasks live
          WHERE live.knowledge_demand_id = demand.id AND live.task_type = 'source_discovery'
            AND live.status IN ('queued','claimed','running')
        )`,
  )

  // A continuation may legitimately revisit the same fragment, but the
  // fragment retry budget is finite. Older schedulers could reserve an
  // eleventh pass; claim then tried to increment attempts past the database
  // constraint and every executor repeatedly hit the same unclaimable task.
  // Terminalize that already-materialized task before any executor can lease
  // it. A mixed batch releases its unexhausted members for another task.
  const exhaustedFragmentTasks = await client.query<{
    id: string
    source_candidate_id: string | null
    processing_run_id: string | null
  }>(
    `UPDATE pipeline_tasks task
        SET status = 'failed',
            failure_code = 'FRAGMENT_ATTEMPTS_EXHAUSTED',
            failure_message =
              'A continuation fragment exhausted its analysis retry budget.',
            completed_at = now(),
            updated_at = now()
      WHERE task.status = 'queued'
        AND task.task_type = 'fragment_analysis'
        AND EXISTS (
          SELECT 1
            FROM source_fragments fragment
           WHERE fragment.reservation_task_id = task.id
             AND fragment.attempts >= 10
        )
      RETURNING task.id, task.source_candidate_id, task.processing_run_id`,
  )
  for (const task of exhaustedFragmentTasks.rows) {
    await client.query(
      `UPDATE source_fragments
          SET status = CASE WHEN attempts >= 10 THEN 'failed' ELSE 'queued' END,
              disposition = CASE WHEN attempts >= 10
                THEN 'targeted_retry' ELSE disposition END,
              disposition_reason = CASE WHEN attempts >= 10
                THEN 'targeted_retry' ELSE disposition_reason END,
              disposition_detail = CASE WHEN attempts >= 10
                THEN 'Analysis retry budget exhausted after repeated continuation.'
                ELSE disposition_detail END,
              reservation_task_id = NULL,
              updated_at = now()
        WHERE reservation_task_id = $1
          AND status IN ('reserved', 'analyzing')`,
      [task.id],
    )
    await recordEvent(client, {
      taskId: task.id,
      sourceId: task.source_candidate_id,
      stage: 'analyze',
      event: 'failed',
      message: 'Fragment analysis retry budget was exhausted.'
    })
  }
  const exhaustedFragmentRunIds = exhaustedFragmentTasks.rows.flatMap(
    (task) => task.processing_run_id ? [task.processing_run_id] : [],
  )
  if (exhaustedFragmentRunIds.length > 0) {
    await reconcileTerminalProcessingRunsWithClient(
      client,
      [...new Set(exhaustedFragmentRunIds)],
    )
  }


  await client.query(
    `UPDATE agent_runs run
        SET status = 'failed',
            error_code = 'ORPHANED_AGENT_RUN',
            completed_at = now()
      WHERE run.status = 'running'
        AND run.started_at < now() - interval '15 minutes'
        AND NOT EXISTS (
          SELECT 1
          FROM pipeline_tasks task
          WHERE task.id = run.pipeline_task_id
            AND task.status IN ('claimed', 'running')
        )`,
  )

  await client.query(
    `UPDATE pipeline_tasks pt
        SET status = CASE
              WHEN et.status = 'completed' THEN 'completed'
              ELSE 'failed'
            END,
            result = jsonb_build_object(
              'expert_task_status', et.status,
              'revision_id', et.result_revision_id
            ),
            failure_code = et.failure_code,
            failure_message = et.failure_message,
            completed_at = coalesce(et.completed_at, now()),
            updated_at = now()
       FROM expert_tasks et
      WHERE pt.expert_task_id = et.id
        AND pt.task_type = 'expert_research'
        AND pt.status IN ('queued', 'claimed', 'running')
        AND et.status IN ('completed', 'failed', 'cancelled', 'expired')`,
  )
}

async function queueExpertWork(client: DatabaseClient): Promise<boolean> {
  const expert = await client.query<{
    id: string
    public_id: string
    question: string
    network_context: Record<string, unknown>
  }>(
    `SELECT id, public_id, question, network_context
       FROM expert_tasks
      WHERE status = 'queued'
        AND NOT EXISTS (
          SELECT 1
          FROM pipeline_tasks pt
          WHERE pt.expert_task_id = expert_tasks.id
            AND pt.status IN ('queued', 'claimed', 'running')
        )
      ORDER BY priority DESC, created_at
      LIMIT 1
      FOR UPDATE SKIP LOCKED`,
  )
  const task = expert.rows[0]
  if (!task) return false
  const id = await insertTask(client, {
    type: 'expert_research',
    stage: 'analyze',
    priority: aiPriorities.expert,
    dedupeKey: `expert:${task.id}`,
    expertTaskId: task.id,
    payload: {
      task_id: task.public_id,
      question: task.question,
      network_context: task.network_context
    }
  })
  return Boolean(id)
}

type DeepReviewMode = 'low' | 'medium'

function deepReviewModeFromTask(task: Pick<
  PipelineTaskRow,
  'requested_reasoning_effort' | 'payload'
>): DeepReviewMode {
  return task.requested_reasoning_effort === 'medium' ||
    task.payload['review_pass'] === 'fallback_low'
    ? 'medium'
    : 'low'
}

async function queueDeepReviewWork(
  client: DatabaseClient,
  reviewMode: DeepReviewMode,
  demandOnly = false,
): Promise<boolean> {
  const seed = await client.query<{
    id: string
    pipeline_task_id: string
    source_candidate_id: string | null
    knowledge_demand_id: string | null
    resolution_attempts: number
    resolution_reason: string | null
    resolution_code: string | null
    deep_review_batch_limit: number
    processing_run_id: string | null
    evidence_window: number | null
  }>(
    `SELECT
       kc.id,
       kc.pipeline_task_id,
       pt.source_candidate_id,
       source.knowledge_demand_id,
       kc.resolution_attempts,
       kc.resolution_reason,
       kc.resolution_code,
       kc.deep_review_batch_limit,
       kc.processing_run_id,
       floor(fragment.ordinal / 8.0)::int AS evidence_window
     FROM knowledge_candidates kc
     JOIN pipeline_tasks pt ON pt.id = kc.pipeline_task_id
     LEFT JOIN source_fragments fragment ON fragment.id = kc.source_fragment_id
     LEFT JOIN source_candidates source
       ON source.id = pt.source_candidate_id
     WHERE kc.status IN ('deep_review', 'quarantined')
       AND (NOT $2::boolean OR EXISTS (SELECT 1 FROM knowledge_demands demand
         WHERE demand.id=source.knowledge_demand_id AND demand.status<>'published'
           AND demand.last_error_code IS DISTINCT FROM 'CONTEXT_REQUIRED'))
       AND kc.deep_review_task_id IS NULL
       AND (
         kc.status = 'deep_review'
         OR kc.next_review_at IS NULL
         OR kc.next_review_at <= now()
       )
       AND (
         ($1 = 'low' AND kc.resolution_attempts = 0)
         OR (
           $1 = 'medium'
           AND kc.resolution_attempts > 0
         )
       )
     ORDER BY
       CASE WHEN source.knowledge_demand_id IS NOT NULL THEN 0 ELSE 1 END,
       CASE WHEN kc.status = 'deep_review' THEN 0 ELSE 1 END,
       kc.next_review_at NULLS FIRST,
       kc.created_at
     LIMIT 1
     FOR UPDATE OF kc SKIP LOCKED`,
    [reviewMode, demandOnly],
  )
  const first = seed.rows[0]
  if (!first) return false
  const batchLimit = Math.min(
    reviewMode === 'medium' ? 4 : 8,
    Math.max(1, first.deep_review_batch_limit),
  )

  const batch = await client.query<{
    id: string
    stable_key: string
    payload: Record<string, unknown>
    dangerous: boolean
    confidence: string
    quality_score: string
    resolution_attempts: number
    resolution_reason: string | null
    resolution_code: string | null
    evidence_span_id: string | null
    evidence_content: string | null
    evidence_window: number | null
  }>(
    `SELECT
       kc.id,
       kc.stable_key,
       kc.payload,
       kc.dangerous,
       kc.confidence,
       kc.quality_score,
       kc.resolution_attempts,
       kc.resolution_reason,
       kc.resolution_code,
       fragment.id AS evidence_span_id,
       fragment.content AS evidence_content,
       floor(fragment.ordinal / 8.0)::int AS evidence_window
     FROM knowledge_candidates kc
     JOIN pipeline_tasks pt ON pt.id = kc.pipeline_task_id
     LEFT JOIN source_fragments fragment ON fragment.id = kc.source_fragment_id
     WHERE kc.status IN ('deep_review', 'quarantined')
       AND kc.deep_review_task_id IS NULL
       AND pt.source_candidate_id IS NOT DISTINCT FROM $1::uuid
       AND (
         ($2 = 'low' AND kc.resolution_attempts = 0)
         OR (
           $2 = 'medium'
           AND kc.resolution_attempts > 0
         )
       )
       AND (
         kc.status = 'deep_review'
         OR kc.next_review_at IS NULL
         OR kc.next_review_at <= now()
       )
       AND coalesce(kc.resolution_code, 'unspecified') =
           coalesce($3::text, 'unspecified')
       AND kc.deep_review_batch_limit = $5
       AND kc.processing_run_id IS NOT DISTINCT FROM $6::uuid
       AND floor(fragment.ordinal / 8.0)::int IS NOT DISTINCT FROM $7::int
     ORDER BY kc.created_at
     LIMIT $4
     FOR UPDATE OF kc SKIP LOCKED`,
    [
      first.source_candidate_id,
      reviewMode,
      first.resolution_code,
      batchLimit,
      first.deep_review_batch_limit,
      first.processing_run_id,
      first.evidence_window
    ],
  )
  if (batch.rows.length === 0) return false
  const bounded = batchEvidenceUnits(
    batch.rows.map((candidate) => ({
      id: candidate.id,
      estimatedTokens: Math.ceil((
        JSON.stringify(candidate.payload).length +
        (candidate.evidence_content?.length ?? 0)
      ) / 4),
      evidenceWindow: `${first.processing_run_id ?? first.source_candidate_id ?? 'legacy'}:${first.evidence_window ?? 'legacy'}`,
      errorClass: first.resolution_code
    })),
    reviewMode === 'medium'
      ? { maximumRecords: 4, targetTokens: 16_000, hardTokens: 24_000 }
      : { maximumRecords: 8, targetTokens: 24_000, hardTokens: 32_000 },
  )[0] ?? []
  const selectedIds = new Set(bounded.map((unit) => unit.id))
  const selectedBatch = batch.rows.filter((candidate) => selectedIds.has(candidate.id))
  if (selectedBatch.length === 0) return false
  const candidateIds = selectedBatch.map((candidate) => candidate.id)
  const taskId = await insertTask(client, {
    type: 'candidate_deep_review',
    stage: 'deep_review',
    priority: reviewMode === 'medium'
      ? (first.knowledge_demand_id ? aiPriorities.demand : aiPriorities.deepMedium)
      : (first.knowledge_demand_id ? aiPriorities.demand : aiPriorities.deepLow),
    dedupeKey: `deep-review:${reviewMode}:${sha256Label(
      candidateIds.join(','),
    )}`,
    sourceId: first.source_candidate_id,
    knowledgeDemandId: first.knowledge_demand_id,
    payload: {
      review_pass: reviewMode,
      batch_limit: batchLimit,
      resolution_code: first.resolution_code,
      evidence_window: [...new Map(selectedBatch.flatMap((candidate) =>
        candidate.evidence_span_id && candidate.evidence_content
          ? [[candidate.evidence_span_id, {
              span_id: candidate.evidence_span_id,
              content: candidate.evidence_content
            }] as const]
          : [],
      )).values()],
      candidates: selectedBatch.map(({ evidence_content: _evidence,
        evidence_span_id, evidence_window: _window, ...candidate }) => ({
        ...candidate,
        evidence_span_ids: evidence_span_id ? [evidence_span_id] : []
      }))
    },
    reasoningEffort: reviewMode === 'medium' ? 'medium' : 'low'
  })
  if (!taskId) return false
  await client.query(
    `UPDATE knowledge_candidates
        SET status = 'deep_review',
            deep_review_task_id = $1,
            updated_at = now()
      WHERE id = ANY($2::uuid[])
        AND deep_review_task_id IS NULL`,
    [taskId, candidateIds],
  )
  return true
}

async function queueSourceWork(
  client: DatabaseClient,
  sourceId: string,
  mode: 'mechanical' | 'ai' | 'verification' | 'analysis',
): Promise<boolean> {
  const sourceResult = await client.query<{
    id: string
    status: string
    coverage_target_id: string
    vendor_slug: string | null
    product_family: string | null
    model: string | null
    operating_system_slug: string | null
    version_branch: string | null
    document_role: string
    canonical_url: string | null
    source_ref: string
    source_kind: string
    display_locator: string
    processing_run_id: string | null
    document_type: string
    title: string
    document_version: string | null
    document_date: string | null
    knowledge_demand_id: string | null
    demand_question: string | null
  }>(
    `SELECT
       sc.id,
       sc.status,
       sc.coverage_target_id,
       coalesce(ct.vendor_slug, sc.declared_vendor) AS vendor_slug,
       ct.product_family,
       ct.model,
       coalesce(ct.operating_system_slug, sc.declared_operating_system)
         AS operating_system_slug,
       ct.version_branch,
       ct.document_role,
       sc.canonical_url,
       sc.source_ref,
       sc.source_kind,
       sc.display_locator,
       run.id AS processing_run_id,
       sc.document_type,
       sc.title,
       sc.document_version,
       sc.document_date,
       sc.knowledge_demand_id,
       demand.question AS demand_question
     FROM source_candidates sc
     LEFT JOIN coverage_targets ct ON ct.id = sc.coverage_target_id
     LEFT JOIN LATERAL (
       SELECT current_run.id
       FROM source_processing_runs current_run
       WHERE current_run.source_candidate_id = sc.id
         AND (
           current_run.status IN (
             'queued', 'acquiring', 'converting', 'segmenting', 'extracting',
             'auditing', 'repairing', 'reconciling', 'normalizing',
             'publishing', 'paused'
           )
           OR EXISTS (
             SELECT 1
             FROM source_fragments remaining_fragment
             WHERE remaining_fragment.processing_run_id = current_run.id
               AND remaining_fragment.status = 'queued'
               AND remaining_fragment.reservation_task_id IS NULL
           )
           OR ($2 IN ('verification', 'ai') AND EXISTS (
             SELECT 1 FROM knowledge_candidates pending
             WHERE pending.processing_run_id = current_run.id
               AND pending.status = 'analyzed'
               AND pending.verification_task_id IS NULL
           ))
         )
       ORDER BY
         -- A newer auditing run must not hide unfinished evidence from an
         -- older run. Keep the original run identity and its bounded retries.
         CASE WHEN ($2 IN ('analysis', 'ai') AND EXISTS (
           SELECT 1 FROM source_fragments pending
           WHERE pending.processing_run_id = current_run.id
             AND pending.status = 'queued'
             AND pending.reservation_task_id IS NULL
         )) OR ($2 IN ('verification', 'ai') AND EXISTS (
           SELECT 1 FROM knowledge_candidates pending
           WHERE pending.processing_run_id = current_run.id
             AND pending.status = 'analyzed'
             AND pending.verification_task_id IS NULL
         )) THEN 0 ELSE 1 END,
         CASE WHEN current_run.status IN (
           'queued', 'acquiring', 'converting', 'segmenting', 'extracting',
           'auditing', 'repairing', 'reconciling', 'normalizing',
           'publishing', 'paused'
         ) THEN 0 ELSE 1 END,
         current_run.created_at DESC
       LIMIT 1
     ) run ON true
     LEFT JOIN knowledge_demands demand ON demand.id = sc.knowledge_demand_id
     WHERE sc.id = $1
     FOR NO KEY UPDATE OF sc`,
    [sourceId, mode],
  )
  const source = sourceResult.rows[0]
  if (!source) {
    await client.query(
      `DELETE FROM active_source_slots
       WHERE source_candidate_id = $1`,
      [sourceId],
    )
    await client.query(
      `UPDATE pipeline_settings
          SET active_source_id = NULL,
              updated_at = now()
        WHERE singleton`,
    )
    return false
  }

  const terminalSource = [
    'completed',
    'completed_with_exceptions',
    'duplicate',
    'rejected'
  ].includes(source.status)
  if (terminalSource && mode !== 'verification') {
    await client.query(
      `DELETE FROM active_source_slots
       WHERE source_candidate_id = $1`,
      [source.id],
    )
    await client.query(
      `UPDATE pipeline_settings
          SET active_source_id = NULL,
              updated_at = now(),
              updated_by = 'scheduler-terminal-source'
        WHERE singleton AND active_source_id = $1`,
      [source.id],
    )
    return false
  }

  const basePayload = {
    source_id: source.id,
    canonical_url: source.canonical_url ??
      `https://mcp.clideck.com/sources/${source.source_ref}`,
    source_ref: source.source_ref,
    source_kind: source.source_kind,
    document_type: source.document_type,
    title: source.title,
    document_version: source.document_version,
    document_date: source.document_date
      ? new Date(source.document_date).toISOString().slice(0, 10)
      : null,
    coverage_target: {
      vendor_slug: source.vendor_slug,
      product_family: source.product_family,
      model: source.model,
      operating_system_slug: source.operating_system_slug,
      version_branch: source.version_branch,
      document_role: source.document_role
    }
    ,processing_run_id: source.processing_run_id
  }
  const sourceWorkScope = source.processing_run_id
    ? `processing-run:${source.processing_run_id}`
    : `source:${source.id}`
  const taskPriority = source.knowledge_demand_id ? aiPriorities.demand : null
  if (source.knowledge_demand_id) {
    await client.query(
      `UPDATE knowledge_demands
          SET status = CASE
                WHEN $2 = ANY($3::text[]) THEN 'acquiring'
                ELSE 'processing'
              END,
              source_candidate_id = coalesce(source_candidate_id, $4),
              last_seen_at = now()
        WHERE id = $1
          AND status <> 'published'`,
      [
        source.knowledge_demand_id,
        source.status,
        ['discovered', 'approved', 'acquiring'],
        source.id
      ],
    )
  }

  if (['discovered', 'approved', 'acquiring'].includes(source.status)) {
    if (mode !== 'mechanical') return false
    return Boolean(await insertTask(client, {
      type: 'source_acquisition',
      stage: 'acquire',
      priority: taskPriority ?? 80,
      dedupeKey: `${sourceWorkScope}:acquire`,
      coverageTargetId: source.coverage_target_id,
      sourceId: source.id,
      knowledgeDemandId: source.knowledge_demand_id,
      processingRunId: source.processing_run_id,
      payload: basePayload
    }))
  }
  if (['acquired', 'converting'].includes(source.status)) {
    if (mode !== 'mechanical') return false
    return Boolean(await insertTask(client, {
      type: 'source_conversion',
      stage: 'convert',
      priority: taskPriority ?? 78,
      dedupeKey: `${sourceWorkScope}:convert`,
      coverageTargetId: source.coverage_target_id,
      sourceId: source.id,
      knowledgeDemandId: source.knowledge_demand_id,
      processingRunId: source.processing_run_id,
      payload: basePayload
    }))
  }
  if (['converted', 'chunking'].includes(source.status)) {
    if (mode !== 'mechanical') return false
    return Boolean(await insertTask(client, {
      type: 'source_chunking',
      stage: 'chunk',
      priority: taskPriority ?? 76,
      dedupeKey: `${sourceWorkScope}:chunk`,
      coverageTargetId: source.coverage_target_id,
      sourceId: source.id,
      knowledgeDemandId: source.knowledge_demand_id,
      processingRunId: source.processing_run_id,
      payload: basePayload
    }))
  }

  if (
    mode === 'ai' ||
    mode === 'verification'
  ) {
    // Fidelity is an asynchronous audit lane; Analyze stays in extraction.
    const verifier = (await readExecutionProfiles(client)).find((profile) => profile.profile_id === 'luna')!
    const fidelityCandidates = await client.query<{
      id: string
      stable_key: string
      payload: Record<string, unknown>
      dangerous: boolean
      confidence: string
      quality_score: string
      evidence_span_id: string | null
      evidence_content: string | null
      evidence_window: number | null
      extraction_model: string
      extraction_reasoning_effort: string
      processing_run_id: string | null
    }>(
      `WITH audit_candidates AS MATERIALIZED (
         SELECT kc.*
           FROM knowledge_candidates kc
           JOIN pipeline_tasks origin ON origin.id = kc.pipeline_task_id
          WHERE origin.source_candidate_id = $1
            AND kc.status IN ('verified', 'published')
            AND kc.fidelity_status = 'pending'
            AND kc.fidelity_task_id IS NULL
          ORDER BY kc.created_at
          LIMIT 80
          FOR UPDATE OF kc SKIP LOCKED
       )
       SELECT kc.id, kc.stable_key, kc.payload, kc.dangerous, kc.processing_run_id,
              kc.confidence, kc.quality_score,
              coalesce(extraction.model, 'legacy-unknown') AS extraction_model,
              coalesce(extraction.reasoning_effort, 'unknown') AS extraction_reasoning_effort,
              fragment.id AS evidence_span_id,
              fragment.content AS evidence_content,
              floor(fragment.ordinal / 8.0)::int AS evidence_window
         FROM audit_candidates kc
         LEFT JOIN source_fragments fragment ON fragment.id = kc.source_fragment_id
         LEFT JOIN LATERAL (SELECT run.model, run.reasoning_effort FROM agent_runs run
           WHERE run.pipeline_task_id = kc.pipeline_task_id AND run.started_at <= kc.created_at
           ORDER BY run.started_at DESC LIMIT 1) extraction ON true
        ORDER BY kc.created_at`,
      [source.id],
    )
    if (fidelityCandidates.rows.length > 0) {
      const first = fidelityCandidates.rows[0]!
      fidelityCandidates.rows = fidelityCandidates.rows.filter((candidate) =>
        candidate.processing_run_id === first.processing_run_id &&
        candidate.extraction_model === first.extraction_model && candidate.extraction_reasoning_effort === first.extraction_reasoning_effort)
      const fidelityScope = first.processing_run_id ? `processing-run:${first.processing_run_id}` : `source:${source.id}`
      const qualityProfileKey = fidelityExecutionProfileKey(first.extraction_model, first.extraction_reasoning_effort, verifier.model, verifier.reasoning_effort)
      const quality = await ensureFidelityExecutionProfile(client, qualityProfileKey, first.extraction_model)
      const sampled = fidelityCandidates.rows.filter((candidate) =>
        shouldRunQualityCheck({
          profileKey: qualityProfileKey,
          sampleKey: candidate.id,
          checkedCount: Number(quality.checked_count),
          materialErrorCount: Number(quality.material_error_count),
          forcedFullBatchesRemaining: quality.forced_full_batches_remaining
        }),
      )
      const sampledIds = new Set(sampled.map((candidate) => candidate.id))
      const sampledOut = fidelityCandidates.rows
        .filter((candidate) => !sampledIds.has(candidate.id))
        .map((candidate) => candidate.id)
      if (sampledOut.length > 0) {
        await client.query(
          `UPDATE knowledge_candidates
              SET fidelity_status = 'sampled_out', updated_at = now()
            WHERE id = ANY($1::uuid[]) AND fidelity_status = 'pending'`,
          [sampledOut],
        )
      }
      const bounded = batchEvidenceUnits(
        sampled.map((candidate) => ({
          id: candidate.id,
          estimatedTokens: Math.ceil((
            JSON.stringify(candidate.payload).length +
            (candidate.evidence_content?.length ?? 0)
          ) / 4),
          evidenceWindow: `${first.processing_run_id ?? source.id}:${candidate.evidence_window ?? 'legacy'}`
        })),
        { maximumRecords: 8, targetTokens: 32_000, hardTokens: 40_000 },
      )[0] ?? []
      const boundedIds = new Set(bounded.map((unit) => unit.id))
      const selected = sampled.filter((candidate) => boundedIds.has(candidate.id))
      const ids = selected.map((row) => row.id)
      if (ids.length === 0) return false
      const taskId = await insertTask(client, {
        type: 'candidate_verification',
        stage: 'verify',
        priority: taskPriority ?? aiPriorities.verify,
        dedupeKey: `${fidelityScope}:fidelity:${sha256Label(ids.join(','))}`,
        coverageTargetId: source.coverage_target_id,
        sourceId: source.id,
        knowledgeDemandId: source.knowledge_demand_id,
        processingRunId: first.processing_run_id,
        payload: {
          ...basePayload,
          processing_run_id: first.processing_run_id,
          audit_mode: 'fidelity',
          quality_profile_key: qualityProfileKey,
          quality_extraction_model: first.extraction_model,
          quality_extraction_reasoning_effort: first.extraction_reasoning_effort,
          evidence_window: [...new Map(selected.flatMap((candidate) =>
            candidate.evidence_span_id && candidate.evidence_content
              ? [[candidate.evidence_span_id, {
                  span_id: candidate.evidence_span_id,
                  content: candidate.evidence_content
                }] as const]
              : [],
          )).values()],
          candidates: selected.map(({ evidence_content: _evidence,
            evidence_span_id, evidence_window: _window, ...candidate }) => ({
            ...candidate,
            evidence_span_ids: evidence_span_id ? [evidence_span_id] : []
          }))
        }
      })
      if (!taskId) return false
      await client.query(
        `UPDATE knowledge_candidates
            SET fidelity_task_id = $1, fidelity_status = 'checking',
                updated_at = now()
          WHERE id = ANY($2::uuid[])
            AND fidelity_status = 'pending' AND fidelity_task_id IS NULL`,
        [taskId, ids],
      )
      return true
    }
    if (terminalSource) return false
    const verificationReadiness = await client.query<{
      ready: boolean
    }>(
      `SELECT (
         count(*) >= 32
         OR bool_or(kc.created_at <= now() - interval '15 seconds')
         OR NOT EXISTS (
           SELECT 1
           FROM source_fragments sf
           JOIN source_artifacts sa ON sa.id = sf.source_artifact_id
           WHERE sa.source_candidate_id = $1
             AND sf.processing_run_id IS NOT DISTINCT FROM $2::uuid
             AND sf.status IN ('queued', 'reserved', 'analyzing')
         )
       ) AS ready
       FROM knowledge_candidates kc
       JOIN pipeline_tasks pt ON pt.id = kc.pipeline_task_id
       WHERE pt.source_candidate_id = $1
         AND kc.processing_run_id IS NOT DISTINCT FROM $2::uuid
         AND kc.status = 'analyzed'
         AND kc.verification_task_id IS NULL`,
      [source.id, source.processing_run_id],
    )
    const analyzedCandidates = await client.query<{
      id: string
      stable_key: string
      payload: Record<string, unknown>
      dangerous: boolean
      confidence: string
      quality_score: string
    }>(
      `SELECT
         id,
         stable_key,
         payload,
         dangerous,
         confidence,
         quality_score
       FROM knowledge_candidates
       WHERE status = 'analyzed'
         AND verification_task_id IS NULL
         AND $2::boolean
         AND processing_run_id IS NOT DISTINCT FROM $3::uuid
         AND pipeline_task_id IN (
           SELECT id FROM pipeline_tasks WHERE source_candidate_id = $1
         )
       ORDER BY created_at
       LIMIT 50
       FOR UPDATE SKIP LOCKED`,
      [
        source.id,
        verificationReadiness.rows[0]?.ready ?? false,
        source.processing_run_id
      ],
    )
    if (analyzedCandidates.rows.length > 0) {
      const candidateIds = analyzedCandidates.rows.map((row) => row.id)
      const taskId = await insertTask(client, {
        type: 'candidate_verification',
        stage: 'verify',
        priority: taskPriority ?? aiPriorities.verify,
        dedupeKey: `${sourceWorkScope}:verify:${sha256Label(
          candidateIds.join(','),
        )}`,
        coverageTargetId: source.coverage_target_id,
        sourceId: source.id,
        knowledgeDemandId: source.knowledge_demand_id,
        processingRunId: source.processing_run_id,
        payload: {
          ...basePayload,
          candidates: analyzedCandidates.rows
        }
      })
      if (!taskId) return false
      await client.query(
        `UPDATE knowledge_candidates
            SET verification_task_id = $1,
                updated_at = now()
          WHERE id = ANY($2::uuid[])
            AND status = 'analyzed'
            AND verification_task_id IS NULL`,
        [taskId, candidateIds],
      )
      await client.query(
        `UPDATE source_candidates
            SET status = 'verifying',
                updated_at = now()
          WHERE id = $1`,
        [source.id],
      )
      return true
    }
    if (mode === 'verification') return false
  }

  if (mode === 'ai' || mode === 'analysis') {
    const demandTermPatterns = source.demand_question
      ? knowledgeDemandTermPatterns(source.demand_question)
      : []
    // Lock/bound evidence first; historical-key lookup must not execute for
    // every fragment considered by the relevance sort.
    const queuedFragments = await client.query<{
      id: string
      ordinal: number
      section_title: string | null
      source_locator: string | null
      content: string
      content_hash: string
      prior_candidate_keys: string[]
      retry_pass: number
    }>(
      `WITH selected_fragments AS MATERIALIZED (
       SELECT
         sf.id,
         sf.ordinal,
         sf.section_title,
         sf.source_locator,
         sf.content,
         sf.content_hash,
         CASE WHEN sf.disposition IN ('continuation_required', 'targeted_retry')
           THEN sf.attempts ELSE 0 END AS retry_pass,
         COALESCE((
           SELECT sum(
             CASE WHEN coalesce(sf.section_title, '') ~* demand_pattern THEN 4 ELSE 0 END +
             CASE WHEN sf.content ~* demand_pattern THEN 1 ELSE 0 END
           ) FROM unnest($2::text[]) AS terms(demand_pattern)
         ), 0) AS demand_score
       FROM source_fragments sf
       JOIN source_artifacts sa ON sa.id = sf.source_artifact_id
       WHERE sa.source_candidate_id = $1
         AND sf.processing_run_id IS NOT DISTINCT FROM $3::uuid
         AND sf.status = 'queued'
         AND sf.reservation_task_id IS NULL
       ORDER BY demand_score DESC, sf.ordinal
       LIMIT 16
       FOR UPDATE OF sf SKIP LOCKED
       )
       SELECT selected.id, selected.ordinal, selected.section_title,
         selected.source_locator, selected.content, selected.content_hash, selected.retry_pass,
         coalesce((
           SELECT array_agg(candidate.stable_key ORDER BY candidate.stable_key)
           FROM knowledge_candidates candidate
           WHERE candidate.source_fragment_id = selected.id
         ), '{}'::text[]) AS prior_candidate_keys
       FROM selected_fragments selected
       ORDER BY selected.demand_score DESC, selected.ordinal`,
      [source.id, demandTermPatterns, source.processing_run_id],
    )
    const analysisFragments = boundFragmentAnalysisBatch(
      queuedFragments.rows,
    )
    if (analysisFragments.length > 0) {
      const fragmentIds = analysisFragments.map((row) => row.id)
      const taskId = await insertTask(client, {
        type: 'fragment_analysis',
        stage: 'analyze',
        priority: taskPriority ?? aiPriorities.analyze,
        dedupeKey: `${sourceWorkScope}:analyze:${sha256Label(
          fragmentIds.join(','),
        )}`,
        coverageTargetId: source.coverage_target_id,
        sourceId: source.id,
        knowledgeDemandId: source.knowledge_demand_id,
        processingRunId: source.processing_run_id,
        payload: {
          ...basePayload,
          fragments: analysisFragments
        }
      })
      if (!taskId) return false
      await client.query(
        `UPDATE source_fragments
            SET status = 'reserved',
                reservation_task_id = $1,
                updated_at = now()
          WHERE id = ANY($2::uuid[])
            AND status = 'queued'
            AND reservation_task_id IS NULL`,
        [taskId, fragmentIds],
      )
      await client.query(
        `UPDATE source_candidates
            SET status = 'analyzing',
                updated_at = now()
          WHERE id = $1`,
        [source.id],
      )
      return true
    }
    return false
  }

  const outstanding = await client.query<{ count: number }>(
    `SELECT (
       (SELECT count(*) FROM source_fragments sf
        JOIN source_artifacts sa ON sa.id = sf.source_artifact_id
        WHERE sa.source_candidate_id = $1
          AND sf.processing_run_id IS NOT DISTINCT FROM $2::uuid
          AND sf.status IN ('queued', 'reserved', 'analyzing'))
       +
       (SELECT count(*) FROM knowledge_candidates kc
        JOIN pipeline_tasks pt ON pt.id = kc.pipeline_task_id
        WHERE pt.source_candidate_id = $1
          AND kc.processing_run_id IS NOT DISTINCT FROM $2::uuid
          AND (
            kc.status IN ('analyzed', 'deep_review')
            OR kc.verification_task_id IS NOT NULL
            OR kc.deep_review_task_id IS NOT NULL
          ))
       +
       (SELECT count(*) FROM pipeline_tasks active
        WHERE active.source_candidate_id = $1
          AND active.processing_run_id IS NOT DISTINCT FROM $2::uuid
          AND active.task_type IN (
            'fragment_analysis',
            'candidate_verification',
            'candidate_deep_review'
          )
          AND active.status IN ('queued', 'claimed', 'running'))
     )::int AS count`,
    [source.id, source.processing_run_id],
  )
  if ((outstanding.rows[0]?.count ?? 0) === 0) {
    return Boolean(await insertTask(client, {
      type: 'source_publication',
      stage: 'publish',
      priority: taskPriority ?? 74,
      dedupeKey: `${sourceWorkScope}:publish`,
      coverageTargetId: source.coverage_target_id,
      sourceId: source.id,
      knowledgeDemandId: source.knowledge_demand_id,
      processingRunId: source.processing_run_id,
      payload: basePayload
    }))
  }
  return false
}

async function queueDiscoveryWork(client: DatabaseClient): Promise<boolean> {
  const targetResult = await client.query<{
    id: string
    vendor_slug: string
    product_family: string | null
    model: string | null
    operating_system_slug: string
    version_branch: string | null
    document_role: string
    priority: number
  }>(
    `SELECT
       id,
       vendor_slug,
       product_family,
       model,
       operating_system_slug,
       version_branch,
       document_role,
       priority
     FROM coverage_targets
     WHERE status IN ('queued', 'failed', 'active', 'covered')
     ORDER BY
       CASE
         WHEN status IN ('queued', 'failed') THEN 0
         WHEN next_check_at <= now() THEN 1
         ELSE 2
       END,
       CASE
         WHEN status IN ('active', 'covered')
           AND next_check_at > now()
         THEN last_discovered_at
         ELSE NULL
       END NULLS FIRST,
       next_check_at,
       updated_at,
       priority DESC
     LIMIT 1
     FOR UPDATE SKIP LOCKED`,
  )
  const target = targetResult.rows[0]
  if (!target) return false
  await client.query(
    `UPDATE coverage_targets
        SET status = 'discovering',
            last_discovered_at = now(),
            updated_at = now()
      WHERE id = $1`,
    [target.id],
  )
  return Boolean(await insertTask(client, {
    type: 'source_discovery',
    stage: 'discover',
    priority: Math.min(
      aiPriorities.discover,
      Math.max(1, target.priority),
    ),
    dedupeKey: `coverage:${target.id}:discover`,
    coverageTargetId: target.id,
    payload: {
      coverage_target: target,
      requirements: {
        public_https_only: true,
        official_vendor_sources_only: true,
        no_authenticated_sources: true,
        source_urls_are_internal: true
      }
    }
  }))
}

/**
 * Older versions could mark a demand failed after an AI lease exhausted even
 * though its candidate was already scheduled for another automatic Deep
 * Review.  Recover those durable learning goals without fabricating an answer
 * or creating a duplicate source-discovery task.
 */
async function reconcileTechnicalDemandFailures(
  client: DatabaseClient,
): Promise<void> {
  await client.query(
    `UPDATE knowledge_demands demand
        SET status = 'processing',
            next_retry_at = now(),
            last_seen_at = now()
      WHERE demand.status = 'failed'
        AND demand.last_error_code = ANY($1::text[])
        AND EXISTS (
          SELECT 1
          FROM source_candidates source
          JOIN pipeline_tasks origin
            ON origin.source_candidate_id = source.id
          JOIN knowledge_candidates candidate
            ON candidate.pipeline_task_id = origin.id
          WHERE source.knowledge_demand_id = demand.id
            AND candidate.status IN ('analyzed', 'deep_review')
        )`,
    [[
      'CODEX_PROCESS_FAILED',
      'AGENT_LAUNCH_FAILED',
      'AGENT_RUN_TIMEOUT',
      'LEASE_EXPIRED',
      'LEASE_ATTEMPTS_EXHAUSTED',
      'EMPTY_AGENT_RUN',
      'AGENT_ARTIFACT_REJECTED',
      'AGENT_REPORTING_FAILED'
    ]],
  )
}

async function queueDemandDiscoveryWork(
  client: DatabaseClient,
): Promise<boolean> {
  const demand = await client.query<{
    id: string
    question: string
    tool_name: string
    context: Record<string, unknown>
    coverage_target_id: string
    vendor_slug: string
    product_family: string | null
    model: string | null
    operating_system_slug: string
    version_branch: string | null
    document_role: string
    priority: number
    domain_id: string
    focused_technical_discovery: boolean
    demand_count: number
    discovery_exhausted: boolean
  }>(
    `SELECT
       (demand.domain_id='technical-operations' AND EXISTS(SELECT 1 FROM technical_demand_answers answer
         WHERE answer.demand_id=demand.id AND answer.status IN ('published','unresolved')
           AND answer.answer_status<>'complete' AND cardinality(answer.next_searches)>0)) AS focused_technical_discovery,
       demand.domain_id, demand.id, demand.demand_count,
       coalesce(demand.last_error_code = ANY($1::text[]), false) AS discovery_exhausted,
       demand.question,
       demand.tool_name,
       demand.context,
       demand.coverage_target_id,
       target.vendor_slug,
       target.product_family,
       target.model,
       target.operating_system_slug,
       target.version_branch,
       target.document_role,
       target.priority
     FROM knowledge_demands demand
     JOIN coverage_targets target
       ON target.id = demand.coverage_target_id
     LEFT JOIN knowledge_demand_topic_memberships membership
       ON membership.knowledge_demand_id = demand.id
     LEFT JOIN demand_topics topic ON topic.id = membership.demand_topic_id
     WHERE (demand.status IN ('queued', 'unresolved', 'failed') OR demand.domain_id='technical-operations' AND demand.status='processing')
       AND demand.last_error_code IS DISTINCT FROM 'CONTEXT_REQUIRED'
       AND demand.diagnosis_status = 'completed'
       -- A topic's historical exhaustion must not block a ready user request.
       -- Intake clears this demand's exhaustion on a repeat or feedback.
       -- Technical synthesis independently checks for new linked fragments.
       AND (NOT coalesce(demand.last_error_code = ANY($1::text[]), false)
         OR (demand.domain_id='network' AND demand.next_retry_at < (
           SELECT fresh.updated_at FROM source_candidates fresh
           WHERE fresh.coverage_target_id = demand.coverage_target_id
             AND fresh.status IN ('completed','completed_with_exceptions')
           ORDER BY fresh.updated_at DESC LIMIT 1
         )))
       AND demand.next_retry_at <= now()
       AND NOT EXISTS (
         SELECT 1
         FROM pipeline_tasks active
         WHERE active.knowledge_demand_id = demand.id
           AND active.status IN ('queued', 'claimed', 'running')
           AND (demand.domain_id='network' OR active.task_type IN ('source_discovery','source_acquisition','source_conversion','source_chunking','demand_diagnosis')
             OR active.task_type IN ('technical_answer','technical_answer_review','technical_answer_publication') AND NOT EXISTS(
               SELECT 1 FROM technical_demand_answers answer WHERE answer.demand_id=demand.id
                 AND answer.status IN ('published','unresolved') AND answer.answer_status<>'complete' AND cardinality(answer.next_searches)>0))
       )
     ORDER BY discovery_exhausted,
              demand.priority DESC, topic.last_served_at NULLS FIRST,
              topic.priority_score DESC NULLS LAST,
              demand.first_seen_at
     LIMIT 1
     FOR UPDATE OF demand SKIP LOCKED`,
    [['DISCOVERY_EXHAUSTED', 'DISCOVERY_LEASE_EXHAUSTED']],
  )
  const row = demand.rows[0]
  if (!row) return false
  const latestDiagnosis = await client.query<{
    canonical_context: Record<string, unknown>
    subquestions: unknown[]
    missing_capabilities: string[]
    search_expansions: string[]
    document_roles: string[]
    reasoning_summary: string | null
  }>(
    `SELECT canonical_context, subquestions, missing_capabilities,
            search_expansions, document_roles, reasoning_summary
       FROM knowledge_demand_diagnostics
      WHERE knowledge_demand_id = $1 AND status = 'completed'
      ORDER BY created_at DESC
      LIMIT 1`,
    [row.id],
  )
  const termPatterns = knowledgeDemandTermPatterns(row.question)
  // Technical synthesis reads linked evidence without reassigning source
  // ownership. Do not scan network reuse candidates it cannot use.
  const existingSources = row.domain_id === 'technical-operations' ? [] : (await client.query<{ id: string }>(
    `SELECT source.id
       FROM source_candidates source
       JOIN source_artifacts artifact
         ON artifact.source_candidate_id = source.id
       JOIN source_fragments fragment
         ON fragment.source_artifact_id = artifact.id
       LEFT JOIN knowledge_demand_source_attempts attempt
         ON attempt.knowledge_demand_id = $1
        AND attempt.source_candidate_id = source.id
       LEFT JOIN knowledge_demands previous_demand
         ON previous_demand.id = source.knowledge_demand_id
      WHERE (
          source.knowledge_demand_id = $1
          OR source.coverage_target_id = $2
        )
        AND source.status IN (
          'completed',
          'completed_with_exceptions',
          'rejected',
          'failed'
        )
        AND (
          source.knowledge_demand_id IS NULL
          OR source.knowledge_demand_id = $1
          OR previous_demand.status = 'published'
        )
        AND (
          attempt.knowledge_demand_id IS NULL
          OR (attempt.source_content_hash IS DISTINCT FROM artifact.content_hash
              AND artifact.content_hash <> ALL(attempt.other_content_hashes))
        )
        AND fragment.status IN (
          'analyzed',
          'verified',
          'published',
          'rejected',
          'failed'
        )
        AND fragment.reservation_task_id IS NULL
      GROUP BY source.id
      HAVING cardinality($3::text[])=0 OR sum(COALESCE((
        SELECT sum(CASE WHEN fragment.content ~* demand_pattern THEN 1 ELSE 0 END)
        FROM unnest($3::text[]) AS terms(demand_pattern)
      ),0)) > 0
      ORDER BY sum(COALESCE((
        SELECT sum(
          CASE
            WHEN coalesce(fragment.section_title, '') ~* demand_pattern
              THEN 4
            ELSE 0
          END +
          CASE
            WHEN fragment.content ~* demand_pattern THEN 1
            ELSE 0
          END
        )
        FROM unnest($3::text[]) AS terms(demand_pattern)
      ), 0)) DESC,
      source.updated_at DESC
      LIMIT 8`,
    [row.id, row.coverage_target_id, termPatterns],
  )).rows
  const reused = await reuseDuplicateSourcesForKnowledgeDemand(
    client, row.id, existingSources.map((source) => source.id),
  )
  if (reused.sourceIds.length > 0) {
    await client.query(
      `UPDATE knowledge_demands
          SET status = 'processing',
              source_candidate_id = $2,
              discovery_task_id = NULL,
              last_error_code = NULL,
              next_retry_at = now(),
              last_seen_at = now()
        WHERE id = $1
          AND status <> 'published'`,
      [row.id, reused.sourceIds[0]],
    )
    await client.query(
      `UPDATE demand_topics topic
          SET state = 'active', next_eligible_at = now(),
              last_served_at = now(), updated_at = now()
         FROM knowledge_demand_topic_memberships membership
        WHERE membership.knowledge_demand_id = $1
          AND membership.demand_topic_id = topic.id`,
      [row.id],
    )
    return true
  }
  if (row.discovery_exhausted) {
    // A target update permits local reuse only. If another transaction
    // locked matching fragments, leave the evidence cutoff unchanged.
    if (existingSources.length === 0) {
      await client.query(
        `UPDATE knowledge_demands SET next_retry_at = now() WHERE id = $1`,
        [row.id],
      )
    }
    return true
  }
  const taskId = await insertTask(client, {
    type: 'source_discovery',
    stage: 'discover',
    priority: row.focused_technical_discovery ? 165 : aiPriorities.demand,
    dedupeKey: `demand:${row.id}:discover`,
    coverageTargetId: row.coverage_target_id,
    knowledgeDemandId: row.id,
    queueClass: 'demand',
    payload: {
      focused_technical_discovery: row.focused_technical_discovery,
      demand_count: row.demand_count,
      coverage_target: {
        id: row.coverage_target_id,
        vendor_slug: row.vendor_slug,
        product_family: row.product_family,
        model: row.model,
        operating_system_slug: row.operating_system_slug,
        version_branch: row.version_branch,
        document_role: row.document_role,
        priority: row.priority
      },
      knowledge_demand: {
        question: row.question,
        tool_name: row.tool_name,
        context: row.context,
        diagnosis: latestDiagnosis.rows[0] ?? null
      },
      requirements: {
        public_https_only: true,
        official_vendor_sources_only: true,
        no_authenticated_sources: true,
        source_urls_are_internal: true
      }
    }
  })
  if (!taskId) return false
  await client.query(
    `UPDATE knowledge_demands
        SET status = 'discovering',
            discovery_task_id = $2,
            last_error_code = NULL,
            last_seen_at = now()
      WHERE id = $1`,
    [row.id, taskId],
  )
  await client.query(
    `UPDATE demand_topics topic
        SET state = 'active', next_eligible_at = now(),
            last_served_at = now(), updated_at = now()
       FROM knowledge_demand_topic_memberships membership
      WHERE membership.knowledge_demand_id = $1
        AND membership.demand_topic_id = topic.id`,
    [row.id],
  )
  return true
}

async function queueCandidatePublication(
  client: DatabaseClient,
): Promise<boolean> {
  const readiness = await client.query<{
    count: number
    urgent_count: number
    oldest_waiting_at: string | Date | null
  }>(
    `SELECT
       count(*)::int AS count,
       count(*) FILTER (WHERE EXISTS (
         SELECT 1 FROM pipeline_tasks origin
         JOIN source_candidates source ON source.id=origin.source_candidate_id
         JOIN knowledge_demands demand ON demand.id=source.knowledge_demand_id
         WHERE origin.id=knowledge_candidates.pipeline_task_id AND demand.status<>'published'
       ))::int AS urgent_count,
       min(updated_at) AS oldest_waiting_at
     FROM knowledge_candidates
     WHERE status = 'verified'
       AND publication_task_id IS NULL`,
  )
  const count = readiness.rows[0]?.count ?? 0
  const oldest = readiness.rows[0]?.oldest_waiting_at
  if (
    count === 0 ||
    (
      count < 50 && (readiness.rows[0]?.urgent_count ?? 0) === 0 &&
      (
        !oldest ||
        new Date(oldest).getTime() > Date.now() - 30_000
      )
    )
  ) {
    return false
  }

  const batch = await client.query<{
    id: string
    pipeline_task_id: string
    source_candidate_id: string | null
    knowledge_demand_id: string | null
  }>(
    `SELECT
       candidate.id,
       candidate.pipeline_task_id,
       task.source_candidate_id,
       source.knowledge_demand_id
     FROM knowledge_candidates candidate
     JOIN pipeline_tasks task ON task.id = candidate.pipeline_task_id
     LEFT JOIN source_candidates source
       ON source.id = task.source_candidate_id
     WHERE candidate.status = 'verified'
       AND candidate.publication_task_id IS NULL
     ORDER BY
       CASE WHEN source.knowledge_demand_id IS NOT NULL THEN 0 ELSE 1 END,
       candidate.updated_at,
       candidate.created_at
     LIMIT 50
     FOR UPDATE OF candidate SKIP LOCKED`,
  )
  if (batch.rows.length === 0) return false
  const candidateIds = batch.rows.map((candidate) => candidate.id)
  const sourceIds = [
    ...new Set(
      batch.rows.flatMap((candidate) =>
        candidate.source_candidate_id
          ? [candidate.source_candidate_id]
          : [],
      ),
    )
  ]
  const demandIds = [
    ...new Set(
      batch.rows.flatMap((candidate) =>
        candidate.knowledge_demand_id
          ? [candidate.knowledge_demand_id]
          : [],
      ),
    )
  ]
  const taskId = await insertTask(client, {
    type: 'candidate_publication',
    stage: 'publish',
    priority: demandIds.length > 0 ? aiPriorities.demand : 98,
    dedupeKey: `records:publish:${sha256Label(candidateIds.join(','))}`,
    sourceId: sourceIds.length === 1 ? sourceIds[0]! : null,
    knowledgeDemandId: demandIds.length === 1 ? demandIds[0]! : null,
    queueClass: demandIds.length > 0 ? 'demand' : 'baseline',
    payload: {
      candidate_ids: candidateIds,
      source_ids: sourceIds,
      record_count: candidateIds.length
    }
  })
  if (!taskId) return false
  await client.query(
    `UPDATE knowledge_candidates
        SET publication_task_id = $1,
            updated_at = now()
      WHERE id = ANY($2::uuid[])
        AND status = 'verified'
        AND publication_task_id IS NULL`,
    [taskId, candidateIds],
  )
  return true
}

async function maintainPreparedSourceBuffer(
  client: DatabaseClient,
  target: number,
): Promise<void> {
  const buffered = await client.query<{ count: number }>(
    `SELECT count(*)::int AS count
     FROM source_candidates
     WHERE status IN (
       'approved',
       'acquiring',
       'acquired',
       'converting',
       'converted',
       'chunking',
       'prepared'
     )`,
  )
  let available = Math.max(
    0,
    target - (buffered.rows[0]?.count ?? 0),
  )
  const prepared = await client.query<{ count: number }>(
    `SELECT count(*)::int AS count
     FROM source_candidates
     WHERE status = 'prepared'`,
  )
  const preparationLimit = Math.max(
    0,
    target - (prepared.rows[0]?.count ?? 0),
  )
  const preparationSources = await client.query<{ id: string }>(
    `WITH ranked AS MATERIALIZED (
       SELECT id, (knowledge_demand_id IS NOT NULL) AS is_demand,
              discovered_at,
              row_number() OVER (
                PARTITION BY (knowledge_demand_id IS NOT NULL)
                ORDER BY discovered_at
              ) AS class_rank
         FROM source_candidates
        WHERE status IN (
          'approved', 'acquiring', 'acquired', 'converting',
          'converted', 'chunking'
        )
     )
     SELECT source.id
       FROM ranked
       JOIN source_candidates source ON source.id = ranked.id
      WHERE NOT EXISTS (
        SELECT 1
          FROM pipeline_tasks task
         WHERE task.source_candidate_id = source.id
           AND task.task_type IN (
             'source_acquisition', 'source_conversion', 'source_chunking'
           )
           AND task.status IN ('queued', 'claimed', 'running')
      )
    ORDER BY CASE WHEN ranked.is_demand THEN 0 ELSE 1 END,
       ranked.class_rank,
       ranked.discovered_at
     LIMIT $1`,
    [preparationLimit],
  )
  for (const source of preparationSources.rows) {
    await queueSourceWork(client, source.id, 'mechanical')
  }
  if (available === 0) return

  const discovered = await client.query<{ id: string }>(
    `WITH ranked AS MATERIALIZED (
       SELECT id, (knowledge_demand_id IS NOT NULL) AS is_demand,
              discovered_at,
              row_number() OVER (
                PARTITION BY (knowledge_demand_id IS NOT NULL)
                ORDER BY discovered_at
              ) AS class_rank
         FROM source_candidates
        WHERE status = 'discovered'
     )
     SELECT source.id
       FROM ranked
       JOIN source_candidates source ON source.id = ranked.id
     ORDER BY ranked.class_rank,
       CASE WHEN ranked.is_demand THEN 0 ELSE 1 END,
       ranked.discovered_at
     LIMIT $1
     FOR NO KEY UPDATE OF source SKIP LOCKED`,
    [available],
  )
  for (const source of discovered.rows) {
    await client.query(
      `UPDATE source_candidates
          SET status = 'approved',
              updated_at = now()
        WHERE id = $1
          AND status = 'discovered'`,
      [source.id],
    )
    await queueSourceWork(client, source.id, 'mechanical')
    available -= 1
    if (available <= 0) break
  }
}

export async function queueRunningReprocessMechanicalWork(
  client: DatabaseClient,
  limit: number,
): Promise<number> {
  const sources = await client.query<{ id: string }>(
    `SELECT DISTINCT ON (source.id) source.id
       FROM intake_job_sources item
       JOIN intake_jobs job ON job.id = item.intake_job_id
       JOIN source_candidates source ON source.id = item.source_candidate_id
       JOIN source_processing_runs run
         ON run.source_candidate_id = item.source_candidate_id
        AND run.processing_version = item.processing_version
      WHERE job.job_type = 'reprocess'
        AND job.status IN ('queued', 'running')
        AND item.status = 'running'
        AND run.status IN (
          'queued', 'acquiring', 'converting', 'segmenting'
        )
        AND source.status IN (
          'approved', 'acquiring', 'acquired', 'converting',
          'converted', 'chunking'
        )
        AND NOT EXISTS (
          SELECT 1
            FROM pipeline_tasks task
           WHERE task.source_candidate_id = source.id
             AND task.processing_run_id IS NOT DISTINCT FROM run.id
             AND task.task_type IN (
               'source_acquisition', 'source_conversion', 'source_chunking'
             )
             AND task.status IN ('queued', 'claimed', 'running')
        )
        AND NOT EXISTS (
          SELECT 1
            FROM source_processing_runs newer
           WHERE newer.source_candidate_id = run.source_candidate_id
             AND newer.created_at > run.created_at
             AND newer.status IN (
               'queued', 'acquiring', 'converting', 'segmenting',
               'extracting', 'auditing', 'repairing', 'reconciling',
               'normalizing', 'publishing', 'paused'
             )
        )
      ORDER BY source.id, job.created_at, item.created_at
      LIMIT $1`,
    [limit],
  )
  let queued = 0
  for (const source of sources.rows) {
    if (await queueSourceWork(client, source.id, 'mechanical')) queued += 1
  }
  return queued
}

async function reconcileSourceLanes(
  client: DatabaseClient,
  maxActiveSources: number,
): Promise<string[]> {
  // A worker can finish or exhaust a fragment-analysis task after the source
  // has already advanced to verifying. Clear only references that no longer
  // protect live/queued work; active reservations remain untouched.
  await client.query(
    `UPDATE source_fragments fragment
        SET status = 'queued',
            reservation_task_id = NULL,
            updated_at = now()
      WHERE fragment.status IN ('queued', 'reserved', 'analyzing')
        AND fragment.reservation_task_id IS NOT NULL
        AND NOT EXISTS (
          SELECT 1
          FROM pipeline_tasks task
          WHERE task.id = fragment.reservation_task_id
            AND (
              task.status = 'queued'
              OR (
                task.status IN ('claimed', 'running')
                AND task.lease_until > now()
              )
            )
        )`,
  )
  // Verification is deliberately allowed to overlap later analysis batches.
  // If a source still owns claimable fragments, make it lane-eligible again
  // instead of stranding those fragments behind a downstream source status.
  await client.query(
    `UPDATE source_candidates source
        SET status = 'prepared',
            completed_at = NULL,
            failure_code = NULL,
            failure_message = NULL,
            updated_at = now()
      WHERE source.status IN ('verifying', 'failed')
        AND EXISTS (
          SELECT 1
          FROM source_artifacts artifact
          JOIN source_fragments fragment
            ON fragment.source_artifact_id = artifact.id
          WHERE artifact.source_candidate_id = source.id
            AND fragment.status = 'queued'
            AND fragment.reservation_task_id IS NULL
        )`,
  )
  await client.query(
    `UPDATE source_candidates source
        SET status = 'verifying',
            updated_at = now()
      WHERE source.status IN ('prepared', 'analyzing')
        AND NOT EXISTS (
          SELECT 1
          FROM source_artifacts artifact
          JOIN source_fragments fragment
            ON fragment.source_artifact_id = artifact.id
          WHERE artifact.source_candidate_id = source.id
            AND fragment.status IN ('queued', 'reserved', 'analyzing')
        )`,
  )
  await client.query(
    `DELETE FROM active_source_slots slot
     WHERE slot.slot_number > $1
        OR NOT EXISTS (
          SELECT 1
          FROM source_artifacts artifact
          JOIN source_fragments fragment
            ON fragment.source_artifact_id = artifact.id
          WHERE artifact.source_candidate_id = slot.source_candidate_id
            AND fragment.status IN ('queued', 'reserved', 'analyzing')
        )`,
    [maxActiveSources],
  )

  const occupied = await client.query<{
    slot_number: number
    source_candidate_id: string
  }>(
    `SELECT slot.slot_number, slot.source_candidate_id
     FROM active_source_slots slot
     WHERE slot_number <= $1
     ORDER BY slot_number
     FOR UPDATE OF slot`,
    [maxActiveSources],
  )
  const used = new Set(occupied.rows.map((row) => row.slot_number))
  for (let slot = 1; slot <= maxActiveSources; slot += 1) {
    if (used.has(slot)) continue
    const source = await client.query<{ id: string }>(
      `SELECT source.id
       FROM source_candidates source
       WHERE source.status IN ('prepared', 'analyzing')
         AND NOT EXISTS (
           SELECT 1
           FROM active_source_slots active
           WHERE active.source_candidate_id = source.id
         )
         AND EXISTS (
           SELECT 1
           FROM source_artifacts artifact
           JOIN source_fragments fragment
             ON fragment.source_artifact_id = artifact.id
           WHERE artifact.source_candidate_id = source.id
             AND fragment.status = 'queued'
             AND fragment.reservation_task_id IS NULL
         )
       ORDER BY
         CASE
           WHEN source.knowledge_demand_id IS NOT NULL THEN 0
           ELSE 1
         END,
         CASE source.status WHEN 'analyzing' THEN 0 ELSE 1 END,
         source.updated_at
       LIMIT 1
       FOR NO KEY UPDATE OF source SKIP LOCKED`,
    )
    if (!source.rows[0]) break
    await client.query(
      `INSERT INTO active_source_slots (
         slot_number,
         source_candidate_id
       )
       VALUES ($1, $2)`,
      [slot, source.rows[0].id],
    )
    await client.query(
      `UPDATE source_candidates
          SET status = 'analyzing',
              updated_at = now()
        WHERE id = $1`,
      [source.rows[0].id],
    )
  }

  const active = await client.query<{ source_candidate_id: string }>(
    `SELECT source_candidate_id
     FROM active_source_slots
     WHERE slot_number <= $1
     ORDER BY slot_number`,
    [maxActiveSources],
  )
  await client.query(
    `UPDATE pipeline_settings
        SET active_source_id = $1,
            updated_at = now(),
            updated_by = 'streaming-source-scheduler'
      WHERE singleton`,
    [active.rows[0]?.source_candidate_id ?? null],
  )
  return active.rows.map((row) => row.source_candidate_id)
}

export async function reconcileCompletedSources(
  client: DatabaseClient,
): Promise<void> {
  // A publication task is atomic for the revisions it records, but an older
  // partial batch could complete while leaving a valid candidate reserved by
  // that now-terminal task. Release only that stale reservation so the normal
  // publication scheduler can build a fresh batch; candidate data is unchanged.
  await client.query(
    `UPDATE knowledge_candidates candidate
        SET publication_task_id = NULL,
            updated_at = now()
       FROM pipeline_tasks task
      WHERE task.id = candidate.publication_task_id
        AND task.task_type = 'candidate_publication'
        AND task.status IN ('completed', 'failed', 'cancelled', 'skipped')
        AND candidate.status = 'verified'`,
  )
  await client.query(
    `UPDATE source_candidates source
        SET status = CASE
              WHEN EXISTS (
                SELECT 1
                FROM knowledge_candidates candidate
                JOIN pipeline_tasks task
                  ON task.id = candidate.pipeline_task_id
                WHERE task.source_candidate_id = source.id
                  AND candidate.status IN (
                    'rejected',
                    'conflict',
                    'quarantined',
                    'manual_exception'
                  )
              ) THEN 'completed_with_exceptions'
              ELSE 'completed'
            END,
            failure_code = NULL,
            failure_message = NULL,
            completed_at = coalesce(completed_at, now()),
            updated_at = now()
      WHERE source.status IN (
          'prepared',
          'analyzing',
          'verifying',
          'publishing'
        )
        AND NOT EXISTS (
          SELECT 1
          FROM source_artifacts artifact
          JOIN source_fragments fragment
            ON fragment.source_artifact_id = artifact.id
          WHERE artifact.source_candidate_id = source.id
            AND fragment.status IN ('queued', 'reserved', 'analyzing')
        )
        AND NOT EXISTS (
          SELECT 1
          FROM knowledge_candidates candidate
          JOIN pipeline_tasks task ON task.id = candidate.pipeline_task_id
          WHERE task.source_candidate_id = source.id
            AND candidate.status IN (
              'analyzed',
              'deep_review',
              'verified'
            )
        )
        AND NOT EXISTS (
          SELECT 1
          FROM pipeline_tasks task
          WHERE task.source_candidate_id = source.id
            AND task.status IN ('queued', 'claimed', 'running')
            AND task.task_type IN (
              'fragment_analysis',
              'candidate_verification',
              'candidate_deep_review',
              'candidate_publication'
            )
        )`,
  )
  // Source completion is the authoritative signal that its asynchronous work
  // has drained. Keep the immutable run history, but close the run state once
  // it has no claimable fragments, unresolved candidates, or live tasks.
  await client.query(
    `UPDATE source_processing_runs run
        SET status = 'completed',
            completed_at = coalesce(run.completed_at, now()),
            updated_at = now()
       FROM source_candidates source
      WHERE source.id = run.source_candidate_id
        AND source.status IN (
          'completed', 'completed_with_exceptions', 'duplicate', 'rejected'
        )
        AND run.status IN (
          'queued', 'acquiring', 'converting', 'segmenting', 'extracting',
          'auditing', 'repairing', 'reconciling', 'normalizing', 'publishing'
        )
        AND NOT EXISTS (
          SELECT 1 FROM pipeline_tasks task
           WHERE task.processing_run_id = run.id
             AND task.status IN ('queued', 'claimed', 'running')
        )
        AND NOT EXISTS (
          SELECT 1 FROM source_fragments fragment
           WHERE fragment.processing_run_id = run.id
             AND fragment.status IN ('queued', 'reserved', 'analyzing')
        )
        AND NOT EXISTS (
          SELECT 1 FROM knowledge_candidates candidate
           WHERE candidate.processing_run_id = run.id
             AND candidate.status IN (
               'analyzed', 'verified', 'deep_review', 'quarantined'
             )
        )`,
  )
  await client.query(
    `UPDATE knowledge_demands demand
        SET status = 'unresolved',
            last_error_code = CASE
              WHEN EXISTS (
                SELECT 1
                FROM source_candidates rejected_source
                WHERE rejected_source.knowledge_demand_id = demand.id
                  AND rejected_source.failure_code = 'DEMAND_TERM_NOT_FOUND'
              ) THEN 'DEMAND_SOURCE_UNRELATED'
              ELSE 'KNOWLEDGE_STILL_UNKNOWN'
            END,
            -- A terminal document without an answer is feedback, not a reason
            -- to leave an urgent user question idle. The next discovery gets
            -- the completed URLs as exclusions, while an actual no-result
            -- discovery still applies its longer backoff when it submits zero
            -- distinct official sources.
            next_retry_at = now(),
            last_seen_at = now()
      WHERE demand.status IN ('acquiring', 'processing')
        AND EXISTS (
          SELECT 1
          FROM source_candidates linked_source
          WHERE linked_source.knowledge_demand_id = demand.id
        )
        AND NOT EXISTS (
          SELECT 1
          FROM source_candidates linked_source
          WHERE linked_source.knowledge_demand_id = demand.id
            AND linked_source.status NOT IN (
              'completed',
              'completed_with_exceptions',
              'duplicate',
              'rejected',
              'failed'
            )
        )
        AND NOT EXISTS (
          SELECT 1
          FROM pipeline_tasks task
          WHERE task.knowledge_demand_id = demand.id
            AND task.status IN ('queued', 'claimed', 'running')
        )`,
  )
}

async function queueVerificationFromAnySource(
  client: DatabaseClient,
): Promise<boolean> {
  const source = await client.query<{ id: string }>(
    `SELECT task.source_candidate_id AS id
     FROM knowledge_candidates candidate
     JOIN pipeline_tasks task ON task.id = candidate.pipeline_task_id
     LEFT JOIN source_candidates source
       ON source.id = task.source_candidate_id
     WHERE (
         (
           candidate.status IN ('verified', 'published')
           AND candidate.fidelity_status = 'pending'
           AND candidate.fidelity_task_id IS NULL
         )
         OR (
           candidate.status = 'analyzed'
           AND candidate.verification_task_id IS NULL
         )
       )
       AND task.source_candidate_id IS NOT NULL
     GROUP BY task.source_candidate_id
     ORDER BY
       min(
         CASE WHEN source.knowledge_demand_id IS NOT NULL THEN 0 ELSE 1 END
       ),
       min(candidate.created_at)
     LIMIT 16`,
  )
  for (const row of source.rows) {
    if (await queueSourceWork(client, row.id, 'verification')) return true
  }
  return false
}

async function queueAnalysisFromLanes(
  client: DatabaseClient,
  sourceIds: string[],
): Promise<boolean> {
  for (const sourceId of sourceIds) {
    if (await queueSourceWork(client, sourceId, 'analysis')) return true
  }
  return false
}

async function ensureLegacyWorkInTransaction(
  client: DatabaseClient,
): Promise<void> {
  const scheduler = await client.query<{ acquired: boolean }>(
    `SELECT pg_try_advisory_xact_lock(
       hashtext('clideck-mcp:pipeline-scheduler')
     ) AS acquired`,
  )
  if (!scheduler.rows[0]?.acquired) return
  await reconcileExpiredAndCompletedWork(client)
  // Only the advisory-lock owner clears abandoned probes. Running this bulk
  // update in every concurrent claim and then locking every circuit row could
  // make two executors acquire circuit tuples in opposite orders at startup.
  await clearStaleModelProbes(client)
  const settings = await client.query<{
    enabled: boolean
    ai_model: string
    reasoning_effort: string
    max_concurrent_ai_runs: number
    max_active_sources: number
  }>(
    `SELECT
       enabled,
       ai_model,
       reasoning_effort,
       max_concurrent_ai_runs,
       max_active_sources
     FROM pipeline_settings
     WHERE singleton
     FOR UPDATE`,
  )
  const pipeline = settings.rows[0]
  if (!pipeline?.enabled) return

  // Always materialize a newly-arrived expert task, even when every Luna slot
  // is occupied. Claim ordering then guarantees it receives the next free slot.
  await queueExpertWork(client)

  await client.query(
    `DELETE FROM active_source_slots slots
     USING source_candidates source
     WHERE source.id = slots.source_candidate_id
       AND (
         source.status IN (
           'completed',
           'completed_with_exceptions',
           'duplicate',
           'rejected'
         )
         OR (
           source.status IN ('verifying', 'failed')
           AND EXISTS (
             SELECT 1
             FROM pipeline_tasks deep_source_task
             JOIN knowledge_candidates deep_candidate
               ON deep_candidate.pipeline_task_id =
                  deep_source_task.id
             WHERE deep_source_task.source_candidate_id = source.id
               AND deep_candidate.status = 'deep_review'
           )
           AND NOT EXISTS (
             SELECT 1
             FROM pipeline_tasks active_source_task
             WHERE active_source_task.source_candidate_id = source.id
               AND active_source_task.status IN (
                 'queued',
                 'claimed',
                 'running'
               )
               AND active_source_task.task_type <>
                 'candidate_deep_review'
           )
           AND NOT EXISTS (
             SELECT 1
             FROM source_artifacts active_artifact
             JOIN source_fragments active_fragment
               ON active_fragment.source_artifact_id =
                  active_artifact.id
             WHERE active_artifact.source_candidate_id = source.id
               AND active_fragment.status IN (
                 'queued',
                 'reserved',
                 'analyzing'
               )
           )
           AND NOT EXISTS (
             SELECT 1
             FROM pipeline_tasks pending_source_task
             JOIN knowledge_candidates pending_candidate
               ON pending_candidate.pipeline_task_id =
                  pending_source_task.id
             WHERE pending_source_task.source_candidate_id = source.id
               AND pending_candidate.status IN (
                 'analyzed',
                 'verifying'
               )
           )
         )
       )`,
  )

  const occupiedSourceSlots = await client.query<{ slot_number: number }>(
    `SELECT slot_number
     FROM active_source_slots
     ORDER BY slot_number
     FOR UPDATE`,
  )
  const occupiedNumbers = new Set(
    occupiedSourceSlots.rows.map((slot) => slot.slot_number),
  )
  for (
    let slotNumber = 1;
    slotNumber <= pipeline.max_active_sources;
    slotNumber += 1
  ) {
    if (occupiedNumbers.has(slotNumber)) continue
    const source = await client.query<{ id: string }>(
      `SELECT sc.id
       FROM source_candidates sc
       WHERE (
         sc.status IN (
           'discovered',
           'approved',
           'acquiring',
           'acquired',
           'converting',
           'converted',
           'chunking',
           'analyzing',
           'verifying',
           'publishing'
         )
         OR (
           sc.status = 'failed'
           AND EXISTS (
             SELECT 1
             FROM knowledge_candidates kc
             JOIN pipeline_tasks pt ON pt.id = kc.pipeline_task_id
             WHERE pt.source_candidate_id = sc.id
               AND kc.status IN ('verified', 'deep_review', 'quarantined')
           )
         )
       )
         AND NOT EXISTS (
           SELECT 1
           FROM active_source_slots active
           WHERE active.source_candidate_id = sc.id
         )
         AND NOT (
           sc.status IN ('verifying', 'failed')
           AND EXISTS (
             SELECT 1
             FROM pipeline_tasks deep_source_task
             JOIN knowledge_candidates deep_candidate
               ON deep_candidate.pipeline_task_id =
                  deep_source_task.id
             WHERE deep_source_task.source_candidate_id = sc.id
               AND deep_candidate.status = 'deep_review'
           )
           AND NOT EXISTS (
             SELECT 1
             FROM pipeline_tasks active_source_task
             WHERE active_source_task.source_candidate_id = sc.id
               AND active_source_task.status IN (
                 'queued',
                 'claimed',
                 'running'
               )
               AND active_source_task.task_type <>
                 'candidate_deep_review'
           )
           AND NOT EXISTS (
             SELECT 1
             FROM source_artifacts active_artifact
             JOIN source_fragments active_fragment
               ON active_fragment.source_artifact_id =
                  active_artifact.id
             WHERE active_artifact.source_candidate_id = sc.id
               AND active_fragment.status IN (
                 'queued',
                 'reserved',
                 'analyzing'
               )
           )
           AND NOT EXISTS (
             SELECT 1
             FROM pipeline_tasks pending_source_task
             JOIN knowledge_candidates pending_candidate
               ON pending_candidate.pipeline_task_id =
                  pending_source_task.id
             WHERE pending_source_task.source_candidate_id = sc.id
               AND pending_candidate.status IN (
                 'analyzed',
                 'verifying'
               )
           )
         )
       ORDER BY
         CASE sc.status
           WHEN 'publishing' THEN 0
           WHEN 'verifying' THEN 1
           WHEN 'analyzing' THEN 2
           ELSE 3
         END,
         sc.discovered_at
       LIMIT 1
       FOR NO KEY UPDATE OF sc SKIP LOCKED`,
    )
    const sourceId = source.rows[0]?.id
    if (!sourceId) break
    await client.query(
      `INSERT INTO active_source_slots (
         slot_number, source_candidate_id
       )
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [slotNumber, sourceId],
    )
  }

  const activeSources = await client.query<{
    source_candidate_id: string
  }>(
    `SELECT source_candidate_id
     FROM active_source_slots
     WHERE slot_number <= $1
     ORDER BY slot_number`,
    [pipeline.max_active_sources],
  )
  await client.query(
    `UPDATE pipeline_settings
        SET active_source_id = $1,
            updated_at = now(),
            updated_by = 'multi-source-scheduler'
      WHERE singleton`,
    [activeSources.rows[0]?.source_candidate_id ?? null],
  )
  for (const source of activeSources.rows) {
    await queueSourceWork(
      client,
      source.source_candidate_id,
      'mechanical',
    )
  }

  const activeAi = await client.query<{ count: number }>(
    `SELECT count(*)::int AS count
     FROM pipeline_tasks
     WHERE (
       status IN ('claimed', 'running')
       OR (
         status = 'queued'
         AND task_type NOT IN ('source_discovery', 'source_refresh')
       )
     )
       AND task_type = ANY($1::text[])`,
    [aiTaskTypes],
  )
  let occupiedSlots = activeAi.rows[0]?.count ?? 0
  if (
    occupiedSlots < pipeline.max_concurrent_ai_runs &&
    await queueDeepReviewWork(client, 'low')
  ) {
    occupiedSlots += 1
  }

  const activeAnalysis = await client.query<{ count: number }>(
    `SELECT count(*)::int AS count
     FROM pipeline_tasks
     WHERE status IN ('queued', 'claimed', 'running')
       AND task_type = 'fragment_analysis'`,
  )
  let analysisSlots = activeAnalysis.rows[0]?.count ?? 0
  const desiredAnalysisSlots = pipeline.max_concurrent_ai_runs
  let madeAnalysisProgress = true
  while (
    occupiedSlots < pipeline.max_concurrent_ai_runs &&
    analysisSlots < desiredAnalysisSlots &&
    madeAnalysisProgress
  ) {
    madeAnalysisProgress = false
    for (const source of activeSources.rows) {
      if (
        occupiedSlots >= pipeline.max_concurrent_ai_runs ||
        analysisSlots >= desiredAnalysisSlots
      ) {
        break
      }
      if (
        await queueSourceWork(
          client,
          source.source_candidate_id,
          'analysis',
        )
      ) {
        occupiedSlots += 1
        analysisSlots += 1
        madeAnalysisProgress = true
      }
    }
  }

  let madeSourceProgress = true
  while (
    occupiedSlots < pipeline.max_concurrent_ai_runs &&
    madeSourceProgress
  ) {
    madeSourceProgress = false
    for (const source of activeSources.rows) {
      if (occupiedSlots >= pipeline.max_concurrent_ai_runs) break
      if (
        await queueSourceWork(
          client,
          source.source_candidate_id,
          'ai',
        )
      ) {
        occupiedSlots += 1
        madeSourceProgress = true
      }
    }
  }

  while (occupiedSlots < pipeline.max_concurrent_ai_runs) {
    let queued = await queueExpertWork(client)
    if (!queued) {
      queued = await queueDiscoveryWork(client)
    }
    if (!queued) break
    occupiedSlots += 1
  }
}

async function prepareUrgentDemandSources(client: DatabaseClient, capacity: number): Promise<void> {
  const sources = await client.query<{ id: string }>(
    `SELECT source.id FROM source_candidates source JOIN knowledge_demands demand ON demand.id=source.knowledge_demand_id
      WHERE demand.status<>'published' AND source.status IN ('discovered','approved','acquiring','acquired','converting','converted','chunking')
        AND NOT EXISTS (SELECT 1 FROM pipeline_tasks task WHERE task.source_candidate_id=source.id
          AND task.task_type IN ('source_acquisition','source_conversion','source_chunking') AND task.status IN ('queued','claimed','running'))
      ORDER BY demand.priority DESC,source.discovered_at LIMIT $1 FOR NO KEY UPDATE OF source SKIP LOCKED`, [capacity])
  for (const source of sources.rows) await queueSourceWork(client, source.id, 'mechanical')
}

/** Materialize urgent work before counting the existing background queue.
 * A queued plan must not occupy the opportunity to start a real user request. */
async function queueUrgentDemandWork(client: DatabaseClient, capacity: number): Promise<void> {
  // Each work class may prepare a full operator-capacity queue. A backlog in
  // one class must not block another; physical leases still limit all AI runs.
  // Keep the ready count and refill candidates in the claim's urgent tier.
  const ready = await client.query<{ work_class: string; count: number }>(
    `SELECT CASE task.task_type
        WHEN 'fragment_analysis' THEN 'analysis'
        WHEN 'candidate_verification' THEN 'verification'
        ELSE CASE WHEN task.requested_reasoning_effort='medium' THEN 'deep_medium' ELSE 'deep_low' END
      END work_class,count(*)::int count
      FROM pipeline_tasks task JOIN knowledge_demands demand ON demand.id=task.knowledge_demand_id
      WHERE demand.status<>'published'
        AND demand.last_error_code IS DISTINCT FROM 'CONTEXT_REQUIRED'
        AND (task.status IN ('claimed','running') OR
          (task.status='queued' AND task.available_at<=now() AND ${claimableExecutionSql('task')}))
        AND task.task_type IN ('fragment_analysis','candidate_verification','candidate_deep_review')
      GROUP BY 1`)
  const counts=new Map(ready.rows.map(row=>[row.work_class,row.count]))
  for (const mode of ['analysis','verification'] as const) {
    for (let count=counts.get(mode) ?? 0;count<capacity;count++) {
      const sources=await client.query<{ id: string }>(
        `SELECT source.id FROM source_candidates source JOIN knowledge_demands demand ON demand.id=source.knowledge_demand_id
          WHERE demand.status<>'published'
            AND demand.last_error_code IS DISTINCT FROM 'CONTEXT_REQUIRED'
            AND (source.status IN ('prepared','analyzing','verifying') OR
              ($1='verification' AND source.status IN ('completed','completed_with_exceptions','duplicate','rejected')))
            AND ($1<>'analysis' OR EXISTS (
                SELECT 1 FROM source_artifacts artifact
                JOIN source_fragments fragment ON fragment.source_artifact_id=artifact.id
                WHERE artifact.source_candidate_id=source.id
                  AND fragment.status='queued' AND fragment.reservation_task_id IS NULL
            ))
            AND ($1='analysis' OR source.id IN (
                SELECT DISTINCT origin.source_candidate_id FROM knowledge_candidates candidate
                -- Each candidate has at most one origin by primary key. Keep
                -- that lookup local instead of hashing the entire task history.
                CROSS JOIN LATERAL (
                  SELECT source_candidate_id FROM pipeline_tasks
                  WHERE id=candidate.pipeline_task_id AND source_candidate_id IS NOT NULL
                  LIMIT 1
                ) origin
                WHERE ((candidate.status IN ('verified','published') AND candidate.fidelity_status='pending' AND candidate.fidelity_task_id IS NULL)
                    OR (candidate.status='analyzed' AND candidate.verification_task_id IS NULL))
            ))
          ORDER BY CASE WHEN source.status IN ('prepared','analyzing','verifying') THEN 0 ELSE 1 END,
            (SELECT count(*) FROM pipeline_tasks task WHERE task.source_candidate_id=source.id AND task.status IN ('queued','claimed','running')),
            demand.priority DESC,demand.first_seen_at LIMIT 16`,[mode])
      let queued=false
      for (const source of sources.rows) {
        if (await queueSourceWork(client,source.id,mode)) { queued=true;break }
      }
      if (!queued) break
    }
  }
  for (const mode of ['medium','low'] as const) {
    for (let count=counts.get(`deep_${mode}`) ?? 0;count<capacity;count++) {
      if (!(await queueDeepReviewWork(client,mode,true))) break
    }
  }
}

async function ensureStreamingWorkInTransaction(
  client: DatabaseClient,
): Promise<void> {
  // Every executor asks the scheduler for work before attempting a lease.
  // Serialize that relatively expensive reconciliation without making the
  // other executors wait: a caller that misses the advisory lock can still
  // proceed immediately to claim work already materialized in the queue.
  const scheduler = await client.query<{ acquired: boolean }>(
    `SELECT pg_try_advisory_xact_lock(
       hashtext('clideck-mcp:pipeline-scheduler')
     ) AS acquired`,
  )
  if (!scheduler.rows[0]?.acquired) return
  // Cancel in PostgreSQL before the 10s client deadline, so rollback releases
  // scheduler locks instead of leaving an abandoned query running for minutes.
  await client.query("SET LOCAL statement_timeout = '9s'")
  await reconcileExpiredAndCompletedWork(client)
  const settings = await client.query<{
    enabled: boolean
    ai_model: string
    reasoning_effort: string
    max_concurrent_ai_runs: number
    max_active_sources: number
    prepared_source_target: number
  }>(
    `SELECT
       enabled,
       ai_model,
       reasoning_effort,
       max_concurrent_ai_runs,
       max_active_sources,
       prepared_source_target
     FROM pipeline_settings
     WHERE singleton
     FOR UPDATE`,
  )
  const pipeline = settings.rows[0]
  if (!pipeline?.enabled) return

  await reconcileCompletedSources(client)
  await reconcileTechnicalDemandFailures(client)
  await prepareUrgentDemandSources(client, pipeline.max_concurrent_ai_runs)
  // Reprocess Convert/Chunk work is mechanical and must not compete for an
  // AI source lane. A lane becomes useful only after chunking has produced
  // fragments; coupling the two stranded converted runs indefinitely.
  await queueRunningReprocessMechanicalWork(
    client,
    pipeline.max_active_sources,
  )
  await maintainPreparedSourceBuffer(
    client,
    pipeline.prepared_source_target,
  )
  const activeSourceIds = await reconcileSourceLanes(
    client,
    pipeline.max_active_sources,
  )

  // Publication is deterministic and independent from source completion.
  // Reserve several batches so the mechanical worker can drain a large
  // verified backlog without waiting for the next AI heartbeat.
  for (let batch = 0; batch < 8; batch += 1) {
    if (!(await queueCandidatePublication(client))) break
  }

  // Diagnose an unanswered request before spending discovery capacity. The
  // diagnosis may resolve a retrieval/context miss using existing knowledge.
  for (let index = 0; index < pipeline.max_concurrent_ai_runs; index++) {
    if (!(await queueDemandDiagnosisWork(client))) break
  }
  for (let index = 0; index < pipeline.max_concurrent_ai_runs; index++) {
    if (!(await queueDemandDiscoveryWork(client))) break
  }
  await queueUrgentDemandWork(client, pipeline.max_concurrent_ai_runs)

  await queueExpertWork(client)
  // Older releases could queue a Luna-low fallback after repeated Medium
  // platform failures. Preserve its candidate reservation and evidence, but
  // return the task to normal Medium review: infrastructure incidents must
  // never change the semantic review level.
  await client.query(
    `UPDATE pipeline_tasks
        SET requested_reasoning_effort = 'medium',
            payload = (
              payload
              - 'force_terminal_resolution'
              - 'fallback_reason'
            ) || jsonb_build_object('review_pass', 'medium'),
            updated_at = now()
      WHERE status = 'queued'
        AND task_type = 'candidate_deep_review'
        AND payload->>'review_pass' = 'fallback_low'`,
  )
  // Tasks can survive an application deployment. Normalize every unclaimed
  // AI task so an older numeric priority cannot defeat the current policy.
  await client.query(
    `UPDATE pipeline_tasks
        SET priority = CASE
          WHEN task_type = 'demand_diagnosis' THEN $7::smallint
          WHEN task_type IN ('technical_answer','technical_answer_review') OR task_type='source_discovery' AND payload->>'focused_technical_discovery'='true' THEN 165::smallint
          WHEN knowledge_demand_id IS NOT NULL THEN $8::smallint
          WHEN task_type = 'expert_research' THEN $1::smallint
          WHEN task_type = 'candidate_deep_review'
            AND requested_reasoning_effort = 'medium' THEN $2::smallint
          WHEN task_type = 'candidate_deep_review' THEN $3::smallint
          WHEN task_type = 'candidate_verification' THEN $4::smallint
          WHEN task_type = 'fragment_analysis' THEN $5::smallint
          ELSE $6::smallint
        END,
        updated_at = now()
      WHERE status = 'queued'
        AND task_type = ANY($9::text[])
        AND priority IS DISTINCT FROM CASE
          WHEN task_type = 'demand_diagnosis' THEN $7::smallint
          WHEN task_type IN ('technical_answer','technical_answer_review') OR task_type='source_discovery' AND payload->>'focused_technical_discovery'='true' THEN 165::smallint
          WHEN knowledge_demand_id IS NOT NULL THEN $8::smallint
          WHEN task_type = 'expert_research' THEN $1::smallint
          WHEN task_type = 'candidate_deep_review'
            AND requested_reasoning_effort = 'medium' THEN $2::smallint
          WHEN task_type = 'candidate_deep_review' THEN $3::smallint
          WHEN task_type = 'candidate_verification' THEN $4::smallint
          WHEN task_type = 'fragment_analysis' THEN $5::smallint
          ELSE $6::smallint
        END`,
    [
      aiPriorities.expert,
      aiPriorities.deepMedium,
      aiPriorities.deepLow,
      aiPriorities.verify,
      aiPriorities.analyze,
      aiPriorities.discover,
      aiPriorities.demandDiagnosis,
      aiPriorities.demand,
      aiTaskTypes
    ],
  )
  // A scoped circuit protects only the exact failing Luna work class.  Queued
  // work behind an open circuit is intentionally not claimable, so it must
  // not consume scheduler capacity either: otherwise a Deep Medium incident
  // can make the other three executors look "full" while Analyze and Verify
  // records wait untouched.
  const blockedCircuits = await client.query<AiCircuitRow>(
    `SELECT circuit.task_type,
       CASE WHEN profile.profile_id = 'luna_high' THEN 'medium' ELSE 'low' END AS reasoning_effort,
       circuit.open_until, circuit.probe_executor_id
     FROM pipeline_model_circuits circuit
     JOIN pipeline_execution_profiles profile ON profile.profile_id = circuit.execution_profile
       AND profile.model = circuit.model AND profile.reasoning_effort = circuit.reasoning_effort
     WHERE (circuit.configuration_error OR circuit.open_until > now() OR circuit.probe_executor_id IS NOT NULL)
       AND (profile.fallback_model IS NULL OR EXISTS (
         SELECT 1 FROM pipeline_model_circuits fallback WHERE fallback.execution_profile = profile.profile_id
           AND fallback.task_type = circuit.task_type AND fallback.model = profile.fallback_model
           AND fallback.reasoning_effort = profile.fallback_reasoning_effort
           AND (fallback.configuration_error OR fallback.open_until > now() OR fallback.probe_executor_id IS NOT NULL)
       ))`,
  )
  const isCircuitBlocked = (
    taskType: PipelineTaskRow['task_type'],
    reasoningEffort: 'low' | 'medium',
  ) => blockedCircuits.rows.some((circuit) =>
    circuit.task_type === taskType && circuit.reasoning_effort === reasoningEffort,
  )
  const activeAi = await client.query<{
    scheduler_stage: WeightedAiStage | 'expert' | 'discover'
    count: number
  }>(
    `SELECT
       CASE
         WHEN task_type = 'expert_research' THEN 'expert'
         WHEN task_type = 'candidate_deep_review'
           AND (
             requested_reasoning_effort = 'medium'
             OR payload->>'review_pass' = 'fallback_low'
           )
           THEN 'deep_medium'
         WHEN task_type = 'candidate_deep_review' THEN 'deep_low'
         WHEN task_type = 'candidate_verification' THEN 'verify'
         WHEN task_type = 'fragment_analysis' THEN 'analyze'
         ELSE 'discover'
       END AS scheduler_stage,
       count(*)::int AS count
     FROM pipeline_tasks
     WHERE (
         status IN ('claimed', 'running')
         OR (
           status = 'queued'
           AND available_at <= now()
           AND ${claimableExecutionSql('pipeline_tasks')}
         )
       )
       AND task_type = ANY($1::text[])
       AND NOT (
         status = 'queued'
         AND task_type IN ('source_discovery', 'source_refresh')
       )
     GROUP BY scheduler_stage`,
    [aiTaskTypes],
  )
  const activeCounts: Record<WeightedAiStage, number> = {
    deep_medium: 0,
    deep_low: 0,
    verify: 0,
    analyze: 0
  }
  const queuedDiscovery = await client.query<{ count: number }>(
    `SELECT count(*)::int AS count
       FROM pipeline_tasks
      WHERE status = 'queued'
        AND available_at <= now()
        AND task_type IN ('source_discovery', 'source_refresh')`,
  )
  let occupied = 0
  for (const row of activeAi.rows) {
    occupied += row.count
    if (row.scheduler_stage in activeCounts) {
      activeCounts[row.scheduler_stage as WeightedAiStage] = row.count
    }
  }

  const queueByStage: Record<
    WeightedAiStage,
    () => Promise<boolean>
  > = {
    deep_medium: () => isCircuitBlocked('candidate_deep_review', 'medium')
      ? Promise.resolve(false) : queueDeepReviewWork(client, 'medium'),
    deep_low: () => isCircuitBlocked(
      'candidate_deep_review',
      'low',
    )
      ? Promise.resolve(false)
      : queueDeepReviewWork(client, 'low'),
    verify: () => isCircuitBlocked('candidate_verification', 'low') ? Promise.resolve(false) : queueVerificationFromAnySource(client),
    analyze: () => isCircuitBlocked('fragment_analysis', 'low') ? Promise.resolve(false) : queueAnalysisFromLanes(client, activeSourceIds)
  }
  const allocation = await fillWeightedAiCapacity({
    concurrency: pipeline.max_concurrent_ai_runs,
    occupied,
    activeByStage: activeCounts,
    queueStage: (stage) => queueByStage[stage]()
  })
  occupied = allocation.occupied

  // Discovery is the work-conserving fallback. Keep filling every physical
  // executor lane after higher-priority work is exhausted; next_check_at only
  // orders refreshes and never leaves available capacity idle.
  let reserved = occupied + (queuedDiscovery.rows[0]?.count ?? 0)
  while (
    reserved < pipeline.max_concurrent_ai_runs &&
    !isCircuitBlocked('source_discovery', 'low')
  ) {
    if (!(await queueDiscoveryWork(client))) break
    reserved += 1
  }
}

export async function refillTechnicalAnswerWork(database: Database): Promise<void> {
  const settings = await database.query<{ max_concurrent_ai_runs: number }>(
    'SELECT max_concurrent_ai_runs FROM pipeline_settings WHERE singleton AND enabled',
  )
  const capacity = settings.rows[0]?.max_concurrent_ai_runs ?? 0
  for (let index = 0; index < capacity; index++) {
    const queued = await withTransaction(database, async (client) => {
      // Rank evidence outside the general scheduler transaction, which holds
      // candidate and task locks required by active artifact submissions.
      const scheduler = await client.query<{ acquired: boolean }>(
        `SELECT pg_try_advisory_xact_lock(
           hashtext('clideck-mcp:technical-answer-scheduler')
         ) AS acquired`,
      )
      if (!scheduler.rows[0]?.acquired) return false
      await client.query("SET LOCAL statement_timeout = '9s'")
      return queueTechnicalAnswer(client, insertTask)
    })
    if (!queued) break
  }
}

export async function ensurePipelineWork(
  database: Database,
): Promise<void> {
  await reconcileExpiredPipelineLeases(database)
  // PostgreSQL resolves a deadlock/serialization conflict by rolling the
  // complete scheduler transaction back. Retrying only those explicit,
  // transient database outcomes is safe and prevents a successful artifact
  // submission from being reported as failed by its post-commit refill.
  await withTransientDatabaseRetry(
    () => withTransaction(database, ensureStreamingWorkInTransaction),
    3,
  )
}

export async function claimPipelineTask(
  database: Database,
  config: AppConfig,
  researcherId: string,
  researcherInstanceId = researcherId,
  runtimeProtocolVersion = 1,
): Promise<Record<string, unknown>> {
  await ensurePipelineWork(database)
  return withTransaction(database, async (client) => {
    await client.query(capacityLockSql)
    const settings = await client.query<{
      enabled: boolean
      ai_model: string
      reasoning_effort: string
      max_concurrent_ai_runs: number
      settings_version: number
    }>(
      `SELECT
         enabled,
         ai_model,
         reasoning_effort,
         max_concurrent_ai_runs,
         settings_version
       FROM pipeline_settings
       WHERE singleton`,
    )
    const pipeline = settings.rows[0]
    if (!pipeline?.enabled) {
      await recordExecutorHeartbeat(
        client,
        researcherId,
        researcherInstanceId,
        { status: 'paused' },
      )
      return { enabled: false, reason: 'pipeline_paused' }
    }
    const executorIndex = pipelineExecutorIds.indexOf(researcherId as typeof pipelineExecutorIds[number])
    if (runtimeProtocolVersion === executionProtocolVersion && executorIndex >= pipeline.max_concurrent_ai_runs) {
      await recordExecutorHeartbeat(client, researcherId, researcherInstanceId, { status: 'disabled', reason: 'operator_capacity' })
      return { enabled: true, pipeline_state: 'executor_disabled' }
    }
    const profiles = await readExecutionProfiles(client)
    if (runtimeProtocolVersion !== executionProtocolVersion && profiles.some((profile) =>
      profile.model !== requiredPipelineModel ||
      profile.reasoning_effort !== (profile.profile_id === 'luna_high' ? 'medium' : 'low') ||
      (profile.fallback_model !== null && (profile.profile_id !== 'luna_high' || profile.fallback_model !== fallbackPipelineModel || profile.fallback_reasoning_effort !== 'medium'))
    )) {
      await recordExecutorHeartbeat(client, researcherId, researcherInstanceId, { status: 'standby', reason: 'runtime_upgrade_required' })
      return { enabled: true, pipeline_state: 'runtime_upgrade_required' }
    }
    await clearStaleModelProbes(client)
    const circuits = await client.query<{
      execution_profile: string; task_type: string; model: string; reasoning_effort: ExecutionReasoning;
      open_until: string | Date; probe_executor_id: string | null; configuration_error: boolean
    }>(`SELECT * FROM pipeline_model_circuits ORDER BY execution_profile, task_type, model, reasoning_effort`)
    const runningAi = await client.query<{ count: number }>(
      `SELECT count(*)::int AS count
       FROM pipeline_tasks
       WHERE status IN ('claimed', 'running')
         AND lease_until > now()
         AND task_type = ANY($1::text[])`,
      [aiTaskTypes],
    )
    const activeRuns = runningAi.rows[0]?.count ?? 0
    if (activeRuns >= pipeline.max_concurrent_ai_runs) {
      await recordExecutorHeartbeat(
        client,
        researcherId,
        researcherInstanceId,
        {
          status: 'standby',
          reason: 'capacity_reached',
          configured_concurrency: pipeline.max_concurrent_ai_runs,
          active_luna_runs: activeRuns
        },
      )
      return {
        enabled: true,
        pipeline_state: 'capacity_reached',
        configured_concurrency: pipeline.max_concurrent_ai_runs,
        active_luna_runs: activeRuns
      }
    }

    // An empty repeated search yields to ready evidence work at the same priority.
    // This is ordering only: repeats can still use every lane when no such work exists.
    const selected = await client.query<PipelineTaskRow>(
      `SELECT
         id,
         task_type,
         stage,
         payload,
         coverage_target_id,
         source_candidate_id,
         expert_task_id,
         knowledge_demand_id,
         requested_reasoning_effort,
         execution_profile,
         queue_class
       FROM pipeline_tasks
       LEFT JOIN LATERAL (
         SELECT coalesce((previous.result->>'inserted_sources')::int, 0) = 0
            AND coalesce((previous.result->>'reused_fragments')::int, 0) = 0
            AND coalesce((previous.result->>'reopened_candidates')::int, 0) = 0 AS without_new_evidence
         FROM pipeline_tasks previous
         WHERE pipeline_tasks.task_type = 'source_discovery'
           AND previous.knowledge_demand_id = pipeline_tasks.knowledge_demand_id
           AND previous.task_type = 'source_discovery' AND previous.status = 'completed'
         ORDER BY previous.completed_at DESC
         LIMIT 1
       ) previous_discovery ON true
       WHERE status = 'queued'
         AND available_at <= now()
         AND task_type = ANY($1::text[])
         AND NOT (
           pipeline_tasks.task_type = 'fragment_analysis'
           AND EXISTS (
             SELECT 1
               FROM source_fragments exhausted_fragment
              WHERE exhausted_fragment.reservation_task_id = pipeline_tasks.id
                -- Keep the hashed subplan on the partial reservation index.
                AND exhausted_fragment.reservation_task_id IS NOT NULL
                AND exhausted_fragment.attempts >= 10
           )
         )
         AND ${claimableExecutionSql('pipeline_tasks')}
       ORDER BY CASE WHEN queue_class='demand' AND (knowledge_demand_id IS NULL OR EXISTS (
         SELECT 1 FROM knowledge_demands demand WHERE demand.id=pipeline_tasks.knowledge_demand_id
           AND demand.status<>'published' AND demand.last_error_code IS DISTINCT FROM 'CONTEXT_REQUIRED'
       )) THEN 0 ELSE 1 END, ${claimPrioritySql} DESC,
         CASE WHEN task_type = 'source_discovery' AND previous_discovery.without_new_evidence THEN 1 ELSE 0 END,
         created_at,
         CASE WHEN knowledge_demand_id IS NOT NULL AND source_candidate_id IS NOT NULL THEN 0 ELSE 1 END
       FOR UPDATE OF pipeline_tasks SKIP LOCKED
       LIMIT 1`,
      [aiTaskTypes],
    )
    const task = selected.rows[0]
    if (!task) {
      const blockingCircuit = circuits.rows.find((circuit) =>
        new Date(circuit.open_until).getTime() > Date.now() ||
        circuit.probe_executor_id !== null,
      )
      const activeMechanical = await client.query<{
        task_type: PipelineTaskRow['task_type']
        stage: PipelineTaskRow['stage']
        status: string
      }>(
        `SELECT task_type, stage, status
         FROM pipeline_tasks
         WHERE status IN ('queued', 'claimed', 'running')
         ORDER BY priority DESC, created_at
         LIMIT 1`,
      )
      await recordExecutorHeartbeat(
        client,
        researcherId,
        researcherInstanceId,
        blockingCircuit
          ? {
              status: 'standby',
              reason: 'circuit_cooldown',
              circuit_task_type: blockingCircuit.task_type,
              circuit_reasoning_effort:
                blockingCircuit.reasoning_effort,
              retry_at: blockingCircuit.open_until
            }
          : activeMechanical.rows[0]
          ? {
              status: 'standby',
              reason: 'deterministic_work_in_progress',
              stage: activeMechanical.rows[0].stage,
              task_type: activeMechanical.rows[0].task_type
            }
          : {
              status: 'standby',
              reason: 'scheduler_refill'
            },
      )
      return {
        enabled: true,
        pipeline_state: circuits.rows.some((circuit) =>
          new Date(circuit.open_until).getTime() > Date.now() ||
          circuit.probe_executor_id !== null,
        )
          ? 'scoped_ai_circuit_open'
          : activeMechanical.rows[0]
            ? 'pipeline_work_in_progress'
            : 'scheduler_refill',
        ...(activeMechanical.rows[0]
          ? {
              active_task_type: activeMechanical.rows[0].task_type,
              active_stage: activeMechanical.rows[0].stage
            }
          : {})
      }
    }

    const profile = profiles.find((entry) => entry.profile_id === task.execution_profile)!
    const primaryCircuit = circuits.rows.find((circuit) => circuit.execution_profile === profile.profile_id &&
      circuit.task_type === task.task_type && circuit.model === profile.model && circuit.reasoning_effort === profile.reasoning_effort)
    const usingModelFallback = Boolean(primaryCircuit && (primaryCircuit.configuration_error ||
      new Date(primaryCircuit.open_until).getTime() > Date.now() || primaryCircuit.probe_executor_id !== null) &&
      profile.fallback_model && task.payload['model_fallback_attempted_for'] !== `${profile.model}:${profile.reasoning_effort}`)
    const requestedModel = usingModelFallback ? profile.fallback_model! : profile.model
    const taskReasoning = usingModelFallback ? profile.fallback_reasoning_effort! : profile.reasoning_effort
    const matchingCircuit = circuits.rows.find((circuit) => circuit.execution_profile === profile.profile_id &&
      circuit.task_type === task.task_type && circuit.model === requestedModel && circuit.reasoning_effort === taskReasoning)
    if (matchingCircuit) {
      const probe = await client.query(
        `UPDATE pipeline_model_circuits SET probe_executor_id = $5, updated_at = now()
         WHERE execution_profile = $1 AND task_type = $2 AND model = $3 AND reasoning_effort = $4
           AND probe_executor_id IS NULL AND NOT configuration_error AND open_until <= now() RETURNING task_type`,
        [profile.profile_id, task.task_type, requestedModel, taskReasoning, researcherId],
      )
      if (!probe.rows[0]) {
        await recordExecutorHeartbeat(client, researcherId, researcherInstanceId,
          { status: 'standby', reason: 'circuit_cooldown', model: requestedModel, reasoning_effort: taskReasoning })
        return { enabled: true, pipeline_state: 'scoped_ai_circuit_open' }
      }
    }

    // Persist the claim payload in the first task update. Updating it again
    // makes PostgreSQL recheck unchanged parent FKs while holding capacity.
    let payload = usingModelFallback
      ? { ...task.payload, model_fallback_attempted_for: `${profile.model}:${profile.reasoning_effort}` }
      : task.payload
    if (payload['audit_mode'] === 'fidelity') {
      payload = { ...payload, quality_profile_key: fidelityExecutionProfileKey(
        String(payload['quality_extraction_model'] ?? 'legacy-unknown'),
        String(payload['quality_extraction_reasoning_effort'] ?? 'unknown'), requestedModel, taskReasoning) }
    }
    const leaseToken = randomUrlToken()
    const leaseUntil = new Date(
      Date.now() + config.taskLeaseSeconds * 1_000,
    )
    await client.query(
      `UPDATE pipeline_tasks
          SET status = 'running',
              claim_owner = $2,
              lease_token_hash = $3,
              lease_until = $4,
              heartbeat_at = now(),
              attempts = attempts + 1,
              payload = $5::jsonb,
              updated_at = now()
        WHERE id = $1`,
      [
        task.id,
        researcherId,
        sha256(leaseToken),
        leaseUntil.toISOString(),
        JSON.stringify(payload)
      ],
    )
    const run = await client.query<{ id: string }>(
      `INSERT INTO agent_runs (
         pipeline_task_id,
         model,
         reasoning_effort,
         execution_profile, settings_version, fallback_from_model,
         status
       )
       VALUES ($1, $2, $3, $4, $5, $6, 'running')
       RETURNING id`,
      [task.id, requestedModel, taskReasoning, profile.profile_id, pipeline.settings_version, usingModelFallback ? profile.model : null],
    )
    await client.query(
      `UPDATE agent_runs
          SET executor_id = $2
        WHERE id = $1`,
      [run.rows[0]!.id, researcherId],
    )
    await recordExecutorHeartbeat(
      client,
      researcherId,
      researcherInstanceId,
      {
        status: 'running',
        execution_profile: profile.profile_id, settings_version: pipeline.settings_version,
        model: requestedModel,
        fallback_from_model: usingModelFallback
          ? profile.model
          : null,
        reasoning_effort: taskReasoning,
        task_id: task.id,
        task_type: task.task_type,
        stage: task.stage
      },
    )

    if (task.task_type === 'expert_research' && task.expert_task_id) {
      const expert = await client.query<{
        public_id: string
        question: string
        network_context: Record<string, unknown>
      }>(
        `UPDATE expert_tasks
            SET status = 'researching',
                claim_owner = $2,
                lease_token_hash = $3,
                lease_until = $4,
                heartbeat_at = now(),
                attempts = attempts + 1,
                updated_at = now()
          WHERE id = $1
            AND status = 'queued'
          RETURNING public_id, question, network_context`,
        [
          task.expert_task_id,
          researcherId,
          sha256(leaseToken),
          leaseUntil.toISOString()
        ],
      )
      if (!expert.rows[0]) throw new Error('EXPERT_TASK_NOT_AVAILABLE')
      await client.query(
        `INSERT INTO task_public_events (
           task_id, stage, progress_percent, public_message
         ) VALUES (
           $1, 'researching', 25,
           'A Luna executor is researching the requested answer.'
         )`,
        [task.expert_task_id],
      )
      payload = {
        ...payload,
        task_id: expert.rows[0].public_id,
        question: expert.rows[0].question,
        network_context: expert.rows[0].network_context
      }
    }

    if (task.knowledge_demand_id && !task.task_type.startsWith('technical_answer')) {
      const demand = await client.query<Omit<LeasedKnowledgeDemand, 'excluded_source_urls'>>(
        `SELECT demand.question, demand.tool_name, demand.context,
                diagnostic.diagnosis
         FROM knowledge_demands demand
         LEFT JOIN LATERAL (
           SELECT jsonb_build_object(
             'canonical_context', canonical_context, 'subquestions', subquestions,
             'missing_capabilities', missing_capabilities,
             'search_expansions', search_expansions, 'document_roles', document_roles,
             'reasoning_summary', reasoning_summary, 'replay_result', replay_result
           ) AS diagnosis
           FROM knowledge_demand_diagnostics
           WHERE knowledge_demand_id = demand.id AND status = 'completed'
           ORDER BY created_at DESC LIMIT 1
         ) diagnostic ON true
         WHERE demand.id = $1`,
        [task.knowledge_demand_id],
      )
      if (demand.rows[0]) {
        const exhaustedSources = await client.query<{ canonical_url: string }>(
          `SELECT source.canonical_url
           FROM source_candidates source
           LEFT JOIN knowledge_demand_source_attempts attempt
             ON attempt.source_candidate_id = source.id AND attempt.knowledge_demand_id = $1
           WHERE (source.knowledge_demand_id = $1 OR attempt.knowledge_demand_id = $1)
             AND source.canonical_url IS NOT NULL
             AND source.status IN (
               'completed',
               'completed_with_exceptions',
               'duplicate',
               'rejected',
               'failed'
             )
           ORDER BY coalesce(attempt.attempted_at, source.completed_at, source.updated_at) DESC
           LIMIT 64`,
          [task.knowledge_demand_id],
        )
        const previousDiscovery = task.task_type === 'source_discovery'
          ? await client.query<{ result: Record<string, unknown> }>(
            `SELECT result FROM pipeline_tasks
             WHERE knowledge_demand_id = $1 AND task_type = 'source_discovery'
               AND status = 'completed' AND result IS NOT NULL
             ORDER BY completed_at DESC LIMIT 3`, [task.knowledge_demand_id])
          : { rows: [] }
        payload = withLeasedKnowledgeDemand(payload, {
          ...demand.rows[0],
          excluded_source_urls: exhaustedSources.rows.map(
            (source) => source.canonical_url,
          ),
          previous_discovery_attempts: previousDiscovery.rows.map((row) => row.result),
        })
      }
      if (task.task_type === 'demand_diagnosis') {
        await client.query(
          `UPDATE knowledge_demands
              SET status = 'diagnosing', diagnosis_status = 'running',
                  diagnosis_task_id = $2, last_seen_at = now()
            WHERE id = $1 AND status <> 'published'`,
          [task.knowledge_demand_id, task.id],
        )
      }
    }

    if (task.task_type === 'fragment_analysis') {
      const fragmentIds = (
        Array.isArray(payload['fragments'])
          ? payload['fragments']
          : []
      ).flatMap((fragment) =>
        fragment &&
        typeof fragment === 'object' &&
        'id' in fragment &&
        typeof fragment.id === 'string'
          ? [fragment.id]
          : [],
      )
      if (fragmentIds.length > 0) {
        await client.query(
          `UPDATE source_fragments
              SET status = 'analyzing',
                  attempts = attempts + 1,
                  updated_at = now()
            WHERE id = ANY($1::uuid[])
              AND status = 'reserved'
              AND reservation_task_id = $2`,
          [fragmentIds, task.id],
        )
      }
    }

    await recordEvent(client, {
      taskId: task.id,
      sourceId: task.source_candidate_id,
      stage: task.stage,
      event: 'claimed',
      message: `${researcherId} claimed useful ${task.stage} work.`
    })
    return {
      enabled: true,
      pipeline_task_id: task.id,
      task_type: task.task_type,
      stage: task.stage,
      lease_token: leaseToken,
      lease_until: leaseUntil.toISOString(),
      agent_run_id: run.rows[0]!.id,
      requested_reasoning_effort: taskReasoning,
      requested_model: requestedModel,
      execution_profile: profile.profile_id,
      settings_version: pipeline.settings_version,
      fallback_from_model: usingModelFallback ? profile.model : null,
      payload
    }
  })
}

export async function claimMechanicalPipelineTask(
  database: Database,
  config: AppConfig,
  workerId: string,
): Promise<{
  task: PipelineTaskRow
  leaseToken: string
} | null> {
  await ensurePipelineWork(database)
  return withTransaction(database, async (client) => {
    const settings = await client.query<{ enabled: boolean }>(
      `SELECT enabled FROM pipeline_settings WHERE singleton`,
    )
    if (!settings.rows[0]?.enabled) return null

    const selected = await client.query<PipelineTaskRow>(
      `SELECT
         id,
         task_type,
         stage,
         payload,
         coverage_target_id,
         source_candidate_id,
         expert_task_id,
         knowledge_demand_id,
         processing_run_id,
         queue_class
       FROM pipeline_tasks
       WHERE status = 'queued'
         AND available_at <= now()
         AND task_type = ANY($1::text[])
       ORDER BY CASE WHEN queue_class='demand' AND (knowledge_demand_id IS NULL OR EXISTS (
         SELECT 1 FROM knowledge_demands demand WHERE demand.id=pipeline_tasks.knowledge_demand_id
           AND demand.status<>'published' AND demand.last_error_code IS DISTINCT FROM 'CONTEXT_REQUIRED'
       )) THEN 0 ELSE 1 END, ${claimPrioritySql} DESC, created_at
       FOR UPDATE SKIP LOCKED
       LIMIT 1`,
      [mechanicalTaskTypes],
    )
    const task = selected.rows[0]
    if (!task) return null

    const leaseToken = randomUrlToken()
    const leaseUntil = new Date(
      Date.now() + config.taskLeaseSeconds * 1_000,
    )
    await client.query(
      `UPDATE pipeline_tasks
          SET status = 'running',
              claim_owner = $2,
              lease_token_hash = $3,
              lease_until = $4,
              heartbeat_at = now(),
              attempts = attempts + 1,
              updated_at = now()
        WHERE id = $1`,
      [
        task.id,
        workerId,
        sha256(leaseToken),
        leaseUntil.toISOString()
      ],
    )
    if (task.source_candidate_id) {
      const sourceStatuses: Partial<
        Record<PipelineTaskRow['task_type'], string>
      > = {
        source_acquisition: 'acquiring',
        source_conversion: 'converting',
        source_chunking: 'chunking',
        source_publication: 'publishing'
      }
      const sourceStatus = sourceStatuses[task.task_type]
      if (sourceStatus) {
        await client.query(
          `UPDATE source_candidates
              SET status = $2,
                  updated_at = now()
            WHERE id = $1`,
          [task.source_candidate_id, sourceStatus],
        )
      }
    }
    await recordEvent(client, {
      taskId: task.id,
      sourceId: task.source_candidate_id,
      stage: task.stage,
      event: 'started',
      message: `${workerId} started deterministic ${task.stage} work.`
    })
    return { task, leaseToken }
  })
}

export async function heartbeatMechanicalPipelineTask(
  database: Database,
  config: AppConfig,
  taskId: string,
  leaseToken: string,
): Promise<boolean> {
  return withTransaction(
    database,
    (client) => heartbeatMechanicalPipelineTaskWithClient(
      client,
      config,
      taskId,
      leaseToken,
    ),
  )
}

export async function heartbeatMechanicalPipelineTaskWithClient(
  client: DatabaseClient,
  config: AppConfig,
  taskId: string,
  leaseToken: string,
): Promise<boolean> {
  const leaseUntil = new Date(
    Date.now() + config.taskLeaseSeconds * 1_000,
  )
  const renewed = await client.query<{ id: string }>(
    `UPDATE pipeline_tasks
        SET heartbeat_at = now(),
            lease_until = $3,
            updated_at = now()
      WHERE id = $1
        AND status = 'running'
        AND lease_until > now()
        AND lease_token_hash = $2
      RETURNING id`,
    [taskId, sha256(leaseToken), leaseUntil.toISOString()],
  )
  return Boolean(renewed.rows[0])
}

export async function completeMechanicalPipelineTask(
  database: Database,
  taskId: string,
  leaseToken: string,
  result: Record<string, unknown>,
): Promise<void> {
  await withTransaction(database, async (client) => {
    const task = await assertPipelineLease(client, taskId, leaseToken)
    if (!mechanicalTaskTypes.includes(task.task_type)) {
      throw new Error('PIPELINE_TASK_TYPE_INVALID')
    }
    // Compatibility for acquisition adapters that still persist the artifact
    // themselves before acknowledging the task. Native Pipeline 2.0 downloads
    // already create this run and therefore take the no-op branch.
    if (task.task_type === 'source_acquisition' && task.source_candidate_id) {
      const bound = await client.query<{ id: string }>(
        `SELECT id FROM source_processing_runs
          WHERE source_candidate_id = $1
          ORDER BY created_at DESC LIMIT 1`,
        [task.source_candidate_id],
      )
      if (!bound.rows[0]) {
        const artifact = await client.query<{ id: string; content_hash: string }>(
          `SELECT id, content_hash FROM source_artifacts
            WHERE source_candidate_id = $1 AND status <> 'purged'
            ORDER BY acquired_at DESC LIMIT 1`,
          [task.source_candidate_id],
        )
        if (artifact.rows[0]) {
          const processingVersion = `pipeline-v2-${artifact.rows[0].content_hash.slice(-16)}`
          const run = await client.query<{ id: string }>(
            `INSERT INTO source_processing_runs (
               source_candidate_id, source_artifact_id, processing_version,
               converter_version, segmenter_version, extractor_version,
               prompt_version, model_profile, status, started_at
             ) VALUES (
               $1, $2, $3, 'pipeline-v2-convert-1', 'pipeline-v2-segment-1',
               'pipeline-v2-extract-1', 'pipeline-v2-fidelity-1',
               'pinned-agent-runs-v2', 'converting', now()
             )
             ON CONFLICT (source_candidate_id, processing_version)
             DO UPDATE SET source_artifact_id = excluded.source_artifact_id,
                           updated_at = now()
             RETURNING id`,
            [task.source_candidate_id, artifact.rows[0].id, processingVersion],
          )
          await client.query(
            `UPDATE pipeline_tasks SET processing_run_id = $2::uuid,
                    payload = jsonb_set(payload, '{processing_run_id}',
                      to_jsonb($2::text), true), updated_at = now()
              WHERE id = $1`,
            [task.id, run.rows[0]!.id],
          )
        }
      }
    }
    await completeTask(client, task, result)
  })
  await ensurePipelineWork(database)
}

export async function getPipelineTaskStatus(
  database: Database,
  taskId: string,
): Promise<Record<string, unknown>> {
  const result = await database.query<{
    id: string
    task_type: PipelineTaskRow['task_type']
    status: string
    result: Record<string, unknown> | null
    failure_code: string | null
    expert_status: string | null
    expert_artifact_count: number
  }>(
    `SELECT
       pt.id,
       pt.task_type,
       pt.status,
       pt.result,
       pt.failure_code,
       et.status AS expert_status,
       coalesce((
         SELECT count(*)::int
         FROM task_artifacts ta
         WHERE ta.task_id = pt.expert_task_id
           AND ta.artifact_type = 'candidate_revision'
       ), 0)::int AS expert_artifact_count
     FROM pipeline_tasks pt
     LEFT JOIN expert_tasks et ON et.id = pt.expert_task_id
     WHERE pt.id = $1`,
    [taskId],
  )
  const task = result.rows[0]
  if (!task) throw new Error('PIPELINE_TASK_NOT_FOUND')
  const artifactRecorded =
    ['completed', 'failed', 'cancelled', 'skipped'].includes(task.status) ||
    (
      task.task_type === 'expert_research' &&
      task.expert_artifact_count > 0 &&
      ['validating', 'completed'].includes(task.expert_status ?? '')
    )
  return {
    pipeline_task_id: task.id,
    task_type: task.task_type,
    status: task.status,
    artifact_recorded: artifactRecorded,
    result: task.result,
    failure_code: task.failure_code,
    expert_status: task.expert_status
  }
}

export async function recordAgentRunResult(
  database: Database,
  input: z.infer<typeof agentRunResultSchema>,
): Promise<Record<string, unknown>> {
  const result = await database.query<{
    id: string
    executor_id: string | null
    task_type: PipelineTaskRow['task_type'] | null
    reasoning_effort: ExecutionReasoning
    execution_profile: 'luna' | 'luna_high' | null
    model: string
  }>(
    `UPDATE agent_runs run
        SET status = $2,
            input_tokens = $3,
            cached_input_tokens = $4,
            output_tokens = $5,
            reasoning_output_tokens = $6,
            duration_ms = $7,
            error_code = $8,
            process_exit_code = $9,
            diagnostic_code = $10,
            diagnostic_fingerprint = $11,
            published_revisions = coalesce((
              SELECT (pt.result->>'revisions_published')::int
              FROM pipeline_tasks pt
              WHERE pt.id = run.pipeline_task_id
            ), 0),
            completed_at = now()
      FROM pipeline_tasks task
      WHERE run.id = $1
        AND run.status = 'running'
        AND task.id = run.pipeline_task_id
      RETURNING run.id,
                run.executor_id,
                task.task_type,
                run.reasoning_effort,
                run.model, run.execution_profile`,
    [
      input.agent_run_id,
      input.status,
      input.input_tokens,
      input.cached_input_tokens,
      input.output_tokens,
      input.reasoning_output_tokens,
      input.duration_ms,
      input.error_code ?? null,
      input.process_exit_code ?? null,
      input.diagnostic_code ?? null,
      input.diagnostic_fingerprint ?? null
    ],
  )
  if (!result.rows[0]) {
    const existing = await database.query<{
      id: string
      status: string
    }>(
      `SELECT id, status
         FROM agent_runs
        WHERE id = $1`,
      [input.agent_run_id],
    )
    const terminal = existing.rows[0]
    if (!terminal || ![
      'completed', 'failed', 'timed_out', 'cancelled'
    ].includes(terminal.status)) {
      throw new Error('AGENT_RUN_NOT_RUNNING')
    }
    return {
      agent_run_id: terminal.id,
      status: terminal.status,
      already_terminal: true,
      tokens:
        input.input_tokens +
        input.output_tokens +
        input.reasoning_output_tokens
    }
  }
  const run = result.rows[0]
  const executorId = run.executor_id
  const taskType = run.task_type
  const reasoningEffort = run.reasoning_effort
  const runModel = run.model
  const profileId = run.execution_profile ?? (reasoningEffort === 'medium' ? 'luna_high' : 'luna')
  if (input.status === 'completed' && executorId && taskType && isAiTaskType(taskType)) {
    await database.query(`DELETE FROM pipeline_model_circuits WHERE execution_profile = $1 AND task_type = $2
      AND model = $3 AND reasoning_effort = $4 AND probe_executor_id = $5`,
    [profileId, taskType, runModel, reasoningEffort, executorId])
  } else if (input.status === 'failed' && taskType && isAiTaskType(taskType) &&
    retryableCodexPlatformDiagnosticCodes.includes(input.diagnostic_code as typeof retryableCodexPlatformDiagnosticCodes[number]) &&
    input.diagnostic_fingerprint) {
    const failures = await database.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM agent_runs run JOIN pipeline_tasks task ON task.id = run.pipeline_task_id
       WHERE run.status = 'failed' AND run.diagnostic_code = ANY($5::text[])
         AND run.diagnostic_fingerprint = $1 AND task.task_type = $2 AND run.reasoning_effort = $3
         AND run.model = $4 AND run.execution_profile = $6
         AND run.completed_at >= now() - interval '15 minutes'`,
      [input.diagnostic_fingerprint, taskType, reasoningEffort, runModel, retryableCodexPlatformDiagnosticCodes, profileId],
    )
    const configurationError = input.diagnostic_code === 'CODEX_MODEL_UNAVAILABLE'
    const cooldownSeconds = configurationError ? 86400 : codexCircuitCooldownSeconds(failures.rows[0]?.count ?? 0)
    if (cooldownSeconds > 0) await database.query(
      `INSERT INTO pipeline_model_circuits (execution_profile, task_type, model, reasoning_effort,
        diagnostic_fingerprint, open_until, probe_executor_id, configuration_error)
       VALUES ($1, $2, $3, $4, $5, now() + make_interval(secs => $6::int), NULL, $7)
       ON CONFLICT (execution_profile, task_type, model, reasoning_effort) DO UPDATE SET
         diagnostic_fingerprint = excluded.diagnostic_fingerprint,
         open_until = greatest(pipeline_model_circuits.open_until, excluded.open_until),
         configuration_error = excluded.configuration_error,
         probe_executor_id = CASE WHEN pipeline_model_circuits.probe_executor_id IS NULL
           OR pipeline_model_circuits.probe_executor_id = $8 THEN NULL ELSE pipeline_model_circuits.probe_executor_id END,
         updated_at = now()`,
      [profileId, taskType, runModel, reasoningEffort, input.diagnostic_fingerprint, cooldownSeconds, configurationError, executorId],
    )
  }
  return {
    agent_run_id: result.rows[0].id,
    status: input.status,
    tokens:
      input.input_tokens +
      input.output_tokens +
      input.reasoning_output_tokens
  }
}

export async function pausePipelineForSystemFailure(
  database: Database,
  input: z.infer<typeof pipelineSystemFailureSchema>,
  researcherId: string,
): Promise<Record<string, unknown>> {
  return withTransaction(database, async (client) => {
    const corroboration = await client.query<{ count: number }>(
      `SELECT count(*)::int AS count
       FROM (
         SELECT status, error_code
         FROM agent_runs
         WHERE executor_id = $1
           AND completed_at >= now() - interval '15 minutes'
         ORDER BY completed_at DESC
         LIMIT 3
       ) recent
       WHERE status = 'failed'
         AND error_code = 'AGENT_LAUNCH_FAILED'`,
      [researcherId],
    )
    if ((corroboration.rows[0]?.count ?? 0) < 3) {
      throw new Error('PIPELINE_SYSTEM_FAILURE_NOT_CORROBORATED')
    }
    await client.query(
      `UPDATE pipeline_settings
          SET enabled = false,
              paused_reason = $1,
              pause_requested_at = now(),
              control_generation = control_generation + 1,
              updated_at = now(),
              updated_by = $2
        WHERE singleton`,
      [
        `${input.failure_code}: ${input.failure_message}`,
        researcherId
      ],
    )
    await client.query(
      `INSERT INTO pipeline_events (
         stage, event_type, message, metadata
       )
       VALUES (
         'system',
         'paused',
         $1,
         jsonb_build_object('failure_code', $2::text)
       )`,
      [input.failure_message, input.failure_code],
    )
    await recordExecutorHeartbeat(
      client,
      researcherId,
      researcherId,
      {
        status: 'failed',
        failure_code: input.failure_code
      },
    )
    return {
      enabled: false,
      paused_reason: input.failure_code,
      system_failure: true
    }
  })
}

async function assertPipelineLease(
  client: DatabaseClient,
  taskId: string,
  leaseToken: string,
): Promise<PipelineTaskRow> {
  const task = await findPipelineLease(client, taskId, leaseToken)
  if (!task) throw new Error('PIPELINE_LEASE_INVALID')
  return task
}

async function findPipelineLease(
  client: DatabaseClient,
  taskId: string,
  leaseToken: string,
  skipLocked = false,
): Promise<PipelineTaskRow | null> {
  // Lease writers serialize without blocking a demand's foreign-key check
  // on the immutable task ID while the scheduler holds the demand row.
  const task = await client.query<PipelineTaskRow>(
    `SELECT
       id,
       task_type,
       stage,
       payload,
       coverage_target_id,
       source_candidate_id,
       expert_task_id,
       knowledge_demand_id,
       requested_reasoning_effort,
       attempts
     FROM pipeline_tasks
     WHERE id = $1
       AND status = 'running'
       AND lease_until > now()
       AND lease_token_hash = $2
    FOR NO KEY UPDATE${skipLocked ? ' SKIP LOCKED' : ''}`,
    [taskId, sha256(leaseToken)],
  )
  return task.rows[0] ?? null
}

async function findPipelineLeaseSnapshot(
  client: DatabaseClient,
  taskId: string,
  leaseToken: string,
): Promise<PipelineTaskRow | null> {
  const task = await client.query<PipelineTaskRow>(
    `SELECT
       id,
       task_type,
       stage,
       payload,
       coverage_target_id,
       source_candidate_id,
       expert_task_id,
       knowledge_demand_id,
       requested_reasoning_effort,
       attempts
     FROM pipeline_tasks
     WHERE id = $1
       AND status = 'running'
       AND lease_until > now()
       AND lease_token_hash = $2`,
    [taskId, sha256(leaseToken)],
  )
  return task.rows[0] ?? null
}

export async function heartbeatPipelineTask(
  database: Database,
  config: AppConfig,
  taskId: string,
  leaseToken: string,
  researcherId = 'pipeline-coordinator',
  researcherInstanceId = researcherId,
): Promise<Record<string, unknown>> {
  return withTransaction(database, async (client) => {
    const task = await findPipelineLease(client, taskId, leaseToken, true)
    if (!task) {
      // Submission and failure tools own the task row while atomically
      // recording their result. A concurrent heartbeat must not wait behind
      // that row and turn ordinary completion into a query-timeout failure.
      const taskUpdateInProgress = await findPipelineLeaseSnapshot(
        client,
        taskId,
        leaseToken,
      )
      if (taskUpdateInProgress) {
        await recordExecutorHeartbeat(
          client,
          researcherId,
          researcherInstanceId,
          {
            status: 'running',
            reason: 'task_update_in_progress',
            task_id: taskUpdateInProgress.id,
            task_type: taskUpdateInProgress.task_type,
            stage: taskUpdateInProgress.stage
          },
        )
        return {
          enabled: true,
          pipeline_task_id: taskId,
          status: 'running',
          should_stop: false,
          reason: 'task_update_in_progress'
        }
      }
      await recordExecutorHeartbeat(
        client,
        researcherId,
        researcherInstanceId,
        {
          status: 'standby',
          reason: 'lease_lost',
          previous_task_id: taskId
        },
      )
      return {
        enabled: true,
        pipeline_task_id: taskId,
        status: 'lease_lost',
        should_stop: true,
        reason: 'lease_invalid'
      }
    }
    const settings = await client.query<{ enabled: boolean }>(
      `SELECT enabled
       FROM pipeline_settings
       WHERE singleton`,
    )
    if (!settings.rows[0]?.enabled) {
      await client.query(
        `UPDATE pipeline_tasks
            SET status = 'queued',
                claim_owner = NULL,
                lease_token_hash = NULL,
                lease_until = NULL,
                heartbeat_at = NULL,
                failure_code = 'PIPELINE_PAUSED',
                failure_message =
                  'The Luna run was stopped because the pipeline was paused.',
                attempts = greatest(attempts - 1, 0),
                updated_at = now()
          WHERE id = $1`,
        [task.id],
      )
      if (task.task_type === 'fragment_analysis') {
        await client.query(
          `UPDATE source_fragments
              SET status = 'reserved',
                  updated_at = now()
            WHERE reservation_task_id = $1
              AND status = 'analyzing'`,
          [task.id],
        )
      }
      if (task.expert_task_id) {
        await client.query(
          `UPDATE expert_tasks
              SET status = 'queued',
                  claim_owner = NULL,
                  lease_token_hash = NULL,
                  lease_until = NULL,
                  heartbeat_at = NULL,
                  failure_code = NULL,
                  failure_message = NULL,
                  attempts = greatest(attempts - 1, 0),
                  completed_at = NULL,
                  updated_at = now()
            WHERE id = $1
              AND status IN ('claimed', 'researching')`,
          [task.expert_task_id],
        )
      }
      await recordExecutorHeartbeat(
        client,
        researcherId,
        researcherInstanceId,
        {
          status: 'paused',
          previous_task_id: task.id,
          previous_stage: task.stage
        },
      )
      await recordEvent(client, {
        taskId: task.id,
        sourceId: task.source_candidate_id,
        stage: task.stage,
        event: 'paused',
        message: 'The active Luna run was stopped and safely requeued.'
      })
      return {
        enabled: false,
        pipeline_task_id: taskId,
        status: 'queued',
        should_stop: true,
        reason: 'pipeline_paused'
      }
    }
    const leaseUntil = new Date(
      Date.now() + config.taskLeaseSeconds * 1_000,
    )
    await client.query(
      `UPDATE pipeline_tasks
          SET heartbeat_at = now(),
              lease_until = $3,
              updated_at = now()
        WHERE id = $1
          AND lease_token_hash = $2`,
      [taskId, sha256(leaseToken), leaseUntil.toISOString()],
    )
    if (task.expert_task_id) {
      await client.query(
        `UPDATE expert_tasks
            SET heartbeat_at = now(),
                lease_until = $3,
                updated_at = now()
          WHERE id = $1
            AND lease_token_hash = $2`,
        [
          task.expert_task_id,
          sha256(leaseToken),
          leaseUntil.toISOString()
        ],
      )
    }
    await recordExecutorHeartbeat(
      client,
      researcherId,
      researcherInstanceId,
      {
        status: 'running',
        task_id: task.id,
        task_type: task.task_type,
        stage: task.stage,
        lease_until: leaseUntil.toISOString()
      },
    )
    return {
      enabled: true,
      pipeline_task_id: taskId,
      status: 'running',
      lease_until: leaseUntil.toISOString(),
      should_stop: false
    }
  })
}

async function completeTask(
  client: DatabaseClient,
  task: PipelineTaskRow,
  result: Record<string, unknown>,
): Promise<void> {
  await client.query(
    `UPDATE pipeline_tasks
        SET status = 'completed',
            result = $2::jsonb,
            failure_code = NULL,
            failure_message = NULL,
            claim_owner = NULL,
            lease_token_hash = NULL,
            lease_until = NULL,
            completed_at = now(),
            updated_at = now()
      WHERE id = $1`,
    [task.id, JSON.stringify(result)],
  )
  await recordEvent(client, {
    taskId: task.id,
    sourceId: task.source_candidate_id,
    stage: task.stage,
    event: 'completed',
    message: `Completed ${task.task_type.replaceAll('_', ' ')} work.`,
    metadata: result
  })
}

type ReusedDemandSources = {
  sourceIds: string[]
  fragmentCount: number
  candidateCount: number
}

async function reuseDuplicateSourcesForKnowledgeDemand(
  client: DatabaseClient,
  knowledgeDemandId: string,
  duplicateSourceIds: string[],
): Promise<ReusedDemandSources> {
  if (duplicateSourceIds.length === 0) {
    return { sourceIds: [], fragmentCount: 0, candidateCount: 0 }
  }
  const demand = await client.query<{ question: string }>(
    `SELECT question
       FROM knowledge_demands
      WHERE id = $1
        AND status <> 'published'
      FOR UPDATE`,
    [knowledgeDemandId],
  )
  const question = demand.rows[0]?.question
  if (!question) {
    return { sourceIds: [], fragmentCount: 0, candidateCount: 0 }
  }
  const termPatterns = knowledgeDemandTermPatterns(question)
  const fragments = await client.query<{
    id: string
    source_candidate_id: string
    source_content_hash: string
  }>(
    `SELECT
       fragment.id,
       artifact.source_candidate_id,
       artifact.content_hash AS source_content_hash
     FROM source_fragments fragment
     JOIN source_artifacts artifact
       ON artifact.id = fragment.source_artifact_id
     JOIN source_candidates source
       ON source.id = artifact.source_candidate_id
     LEFT JOIN knowledge_demand_source_attempts attempt
       ON attempt.knowledge_demand_id = $1
      AND attempt.source_candidate_id = source.id
     LEFT JOIN knowledge_demands previous_demand
       ON previous_demand.id = source.knowledge_demand_id
     WHERE source.id = ANY($2::uuid[])
       AND source.status IN (
         'completed',
         'completed_with_exceptions',
         'rejected',
         'failed'
       )
       AND (
         source.knowledge_demand_id IS NULL
         OR source.knowledge_demand_id = $1
         OR previous_demand.status = 'published'
       )
       AND (
         attempt.knowledge_demand_id IS NULL
         OR (attempt.source_content_hash IS DISTINCT FROM artifact.content_hash
             AND artifact.content_hash <> ALL(attempt.other_content_hashes))
       )
       AND fragment.status IN (
         'analyzed',
         'verified',
         'published',
         'rejected',
         'failed'
       )
       AND fragment.reservation_task_id IS NULL
       AND (NOT $4::boolean OR fragment.content ~* ANY($3::text[]))
     ORDER BY
       COALESCE((
         SELECT sum(
           CASE
             WHEN coalesce(fragment.section_title, '') ~* demand_pattern
               THEN 4
             ELSE 0
           END +
           CASE
             WHEN fragment.content ~* demand_pattern THEN 1
             ELSE 0
           END
         )
         FROM unnest($3::text[]) AS terms(demand_pattern)
       ), 0) DESC,
       source.updated_at DESC,
       fragment.ordinal
     LIMIT 32
     FOR NO KEY UPDATE OF source, fragment SKIP LOCKED`,
    [knowledgeDemandId, duplicateSourceIds, termPatterns,
      namedDslOperators(question).length > 0 || flashArrayMediaPatterns(question).length > 0],
  )
  if (fragments.rows.length === 0) {
    return { sourceIds: [], fragmentCount: 0, candidateCount: 0 }
  }
  const fragmentIds = fragments.rows.map((fragment) => fragment.id)
  const sourceIds = [
    ...new Set(
      fragments.rows.map((fragment) => fragment.source_candidate_id),
    ),
  ]
  await client.query(
    `UPDATE source_candidates
        SET knowledge_demand_id = $1,
            status = 'prepared',
            completed_at = NULL,
            failure_code = NULL,
            failure_message = NULL,
            updated_at = now()
      WHERE id = ANY($2::uuid[])`,
    [knowledgeDemandId, sourceIds],
  )
  await client.query(
    `UPDATE source_fragments
        SET status = 'queued',
            attempts = 0,
            reservation_task_id = NULL,
            updated_at = now()
      WHERE id = ANY($1::uuid[])`,
    [fragmentIds],
  )
  const reopened = await client.query<{ count: number }>(
    `WITH candidates AS (
       UPDATE knowledge_candidates
          SET status = 'deep_review',
              verification_task_id = NULL,
              deep_review_task_id = NULL,
              publication_task_id = NULL,
              resolution_attempts = 0,
              resolution_code = 'knowledge_demand_recheck',
              resolution_reason =
                'An unanswered MCP request requires a targeted review of existing official evidence.',
              next_review_at = now(),
              updated_at = now()
        WHERE source_fragment_id = ANY($1::uuid[])
          AND status = 'rejected'
          -- A new question can reuse the fragment, but does not repair a
          -- NETWORK_CONTENT_REQUIRED failure after both review passes.
          AND NOT (
            resolution_attempts >= 2
            AND coalesce(payload->>'command', '') = ''
            AND coalesce(payload->'procedure', '[]'::jsonb) = '[]'::jsonb
            AND EXISTS (
              SELECT 1 FROM source_fragments evidence
              WHERE evidence.id = knowledge_candidates.source_fragment_id
                AND evidence.content_hash = knowledge_candidates.payload #>> '{provenance,0,content_hash}'
            )
          )
        RETURNING id
     )
     SELECT count(*)::int AS count FROM candidates`,
    [fragmentIds],
  )
  const candidateCount = reopened.rows[0]?.count ?? 0
  for (const sourceId of sourceIds) {
    const selected = fragments.rows.filter(
      (fragment) => fragment.source_candidate_id === sourceId,
    )
    // Only selected artifacts consumed a reuse attempt. Remember every
    // distinct version in this batch without suppressing unseen versions.
    const [sourceContentHash, ...otherHashes] = new Set(
      selected.map((fragment) => fragment.source_content_hash),
    )
    await client.query(
      `INSERT INTO knowledge_demand_source_attempts (
         knowledge_demand_id,
         source_candidate_id,
         source_content_hash,
         other_content_hashes,
         fragment_count,
         candidate_count,
         attempted_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, now())
       ON CONFLICT (knowledge_demand_id, source_candidate_id)
       DO UPDATE SET
         source_content_hash = excluded.source_content_hash,
         other_content_hashes = knowledge_demand_source_attempts.other_content_hashes
           || knowledge_demand_source_attempts.source_content_hash
           || excluded.other_content_hashes,
         fragment_count = excluded.fragment_count,
         candidate_count = excluded.candidate_count,
         attempted_at = excluded.attempted_at`,
      [
        knowledgeDemandId,
        sourceId,
        sourceContentHash,
        otherHashes,
        selected.length,
        candidateCount,
      ],
    )
  }
  return {
    sourceIds,
    fragmentCount: fragmentIds.length,
    candidateCount,
  }
}

export async function submitSourceDiscovery(
  database: Database,
  input: z.infer<typeof discoverySubmissionSchema>,
  researcherId: string,
  probeSource: typeof probePublicSourceUrl = probePublicSourceUrl,
): Promise<Record<string, unknown>> {
  const safeSources: z.infer<typeof discoverySourceSchema>[] = []
  const preflightFailures = new Map<string, number>()
  let transientPreflightFailure = false
  const seenUrls = new Set<string>()
  const eligibleSources: typeof input.sources = []
  for (const source of input.sources) {
    try {
      assertSafePublicSourceUrlSyntax(source.canonical_url)
      eligibleSources.push(source)
    } catch {
      preflightFailures.set(
        'UNSAFE_PROVENANCE_URL',
        (preflightFailures.get('UNSAFE_PROVENANCE_URL') ?? 0) + 1,
      )
    }
  }
  for (let offset = 0; offset < eligibleSources.length; offset += 8) {
    const batch = eligibleSources.slice(offset, offset + 8)
    const probes = await Promise.all(batch.map(async (source) => ({
      source,
      probe: await probeSource(source.canonical_url)
    })))
    for (const { source, probe } of probes) {
      if (!probe.ok) {
        preflightFailures.set(
          probe.code,
          (preflightFailures.get(probe.code) ?? 0) + 1,
        )
        transientPreflightFailure ||= probe.retryable
        continue
      }
      if (seenUrls.has(probe.finalUrl)) {
        preflightFailures.set(
          'SOURCE_PREFLIGHT_DUPLICATE',
          (preflightFailures.get('SOURCE_PREFLIGHT_DUPLICATE') ?? 0) + 1,
        )
        continue
      }
      seenUrls.add(probe.finalUrl)
      safeSources.push({ ...source, canonical_url: probe.finalUrl })
    }
  }
  const result = await withTransaction(database, async (client) => {
    const task = await assertPipelineLease(
      client,
      input.pipeline_task_id,
      input.lease_token,
    )
    if (
      !['source_discovery', 'source_refresh'].includes(task.task_type) ||
      !task.coverage_target_id
    ) {
      throw new Error('PIPELINE_TASK_TYPE_INVALID')
    }
    const insertedIds: string[] = []
    const duplicateIds: string[] = []
    let duplicates = 0
    for (const source of safeSources) {
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO source_candidates (
           coverage_target_id,
           canonical_url,
           document_type,
           title,
           document_version,
           document_date,
           status,
           discovered_by,
           discovery_pipeline_task_id,
           knowledge_demand_id,
           source_kind,
           source_ref,
           display_locator
         )
         VALUES (
           $1, $2, $3, $4, $5, $6, 'approved', $7, $8, $9,
           'official_web', $10, $2
         )
         ON CONFLICT (canonical_url) DO NOTHING
         RETURNING id`,
        [
          task.coverage_target_id,
          source.canonical_url,
          source.document_type,
          source.title,
          source.document_version ?? null,
          source.document_date ?? null,
          researcherId,
          task.id,
          task.knowledge_demand_id,
          `src_${randomUUID().replaceAll('-', '')}`
        ],
      )
      if (inserted.rows[0]) {
        insertedIds.push(inserted.rows[0].id)
      } else {
        duplicates += 1
        const existing = await client.query<{ id: string }>(
          `SELECT id
             FROM source_candidates
            WHERE canonical_url = $1
            FOR UPDATE`,
          [source.canonical_url],
        )
        if (existing.rows[0]) duplicateIds.push(existing.rows[0].id)
      }
    }
    const reused = task.knowledge_demand_id
      ? await reuseDuplicateSourcesForKnowledgeDemand(
          client,
          task.knowledge_demand_id,
          duplicateIds,
        )
      : { sourceIds: [], fragmentCount: 0, candidateCount: 0 }
    const usefulSourceIds = [...insertedIds, ...reused.sourceIds]
    if (task.knowledge_demand_id && usefulSourceIds.length > 0) {
      await client.query(
        `UPDATE source_candidates source
            SET priority_topic_id = membership.demand_topic_id,
                updated_at = now()
           FROM knowledge_demand_topic_memberships membership
          WHERE membership.knowledge_demand_id = $1
            AND source.id = ANY($2::uuid[])`,
        [task.knowledge_demand_id, usefulSourceIds],
      )
    }
    await client.query(
      `UPDATE coverage_targets
          SET status = CASE WHEN $2 > 0 THEN 'active' ELSE 'covered' END,
              coverage_percent = CASE
                WHEN $2 > 0 THEN greatest(coverage_percent, 5)
                ELSE coverage_percent
              END,
              next_check_at = now() + CASE
                WHEN $3 THEN interval '30 minutes'
                WHEN $2 > 0 THEN interval '7 days'
                ELSE interval '24 hours'
              END,
              updated_at = now()
        WHERE id = $1`,
      [
        task.coverage_target_id,
        usefulSourceIds.length,
        transientPreflightFailure
      ],
    )
    if (usefulSourceIds[0]) {
      await client.query(
        `UPDATE pipeline_settings
            SET active_source_id = $1,
                updated_at = now(),
                updated_by = $2
          WHERE singleton
            AND active_source_id IS NULL`,
        [usefulSourceIds[0], researcherId],
      )
    }
    if (task.knowledge_demand_id) {
      // Apply the existing three-search exhaustion rule to consecutive misses
      // on this request only. Never inherit another topic member's history.
      const requestCount = task.payload['demand_count'] ?? null
      const exhausted = requestCount !== null && usefulSourceIds.length === 0 && (await client.query(
        `SELECT 1 FROM (
           SELECT result, payload FROM pipeline_tasks
           WHERE knowledge_demand_id=$1 AND task_type='source_discovery' AND status='completed'
           ORDER BY completed_at DESC LIMIT 2
         ) recent
         HAVING count(*)=2 AND count(result)=2 AND bool_and(
           payload @> jsonb_build_object('demand_count', $2::int)
           AND result @> '{"inserted_sources":0,"reused_fragments":0,"reopened_candidates":0}'
         )`,
        [task.knowledge_demand_id, requestCount],
      )).rows.length > 0
      await client.query(
        `UPDATE knowledge_demands
            SET status = CASE
                  WHEN $2::uuid IS NOT NULL THEN 'acquiring'
                  WHEN $3::uuid IS NOT NULL THEN 'processing'
                  ELSE 'unresolved'
                END,
                source_candidate_id = coalesce($2, $3),
                discovery_task_id = NULL,
                last_error_code = CASE
                  WHEN $5 AND demand_count=$6 THEN 'DISCOVERY_EXHAUSTED'
                  WHEN $2::uuid IS NULL AND $3::uuid IS NULL
                  THEN 'OFFICIAL_SOURCE_NOT_FOUND'
                  ELSE NULL
                END,
                next_retry_at = CASE
                  -- For exhausted discovery this is the evidence cutoff.
                  WHEN $5 OR demand_count<>$6 THEN now()
                  WHEN $2::uuid IS NULL AND $3::uuid IS NULL
                  THEN now() + CASE WHEN $4
                    THEN interval '30 minutes'
                    ELSE interval '15 minutes'
                  END
                  ELSE now()
                END,
                last_seen_at = now()
          WHERE id = $1
            AND status <> 'published'
            AND last_error_code IS DISTINCT FROM 'CONTEXT_REQUIRED'`,
        [
          task.knowledge_demand_id,
          insertedIds[0] ?? null,
          reused.sourceIds[0] ?? null,
          transientPreflightFailure,
          exhausted,
          requestCount,
        ],
      )
      if (usefulSourceIds.length === 0) {
        await client.query(
          `UPDATE demand_topics topic
              SET state = CASE
                    WHEN $2 THEN 'exhausted'
                    ELSE 'cooldown'
                  END,
                  priority_score = greatest(0, priority_score * 0.8),
                  next_eligible_at = CASE
                    WHEN $2 THEN now() + interval '7 days'
                    ELSE now() + interval '15 minutes'
                  END,
                  updated_at = now()
             FROM knowledge_demand_topic_memberships membership
            WHERE membership.knowledge_demand_id = $1
              AND membership.demand_topic_id = topic.id`,
          [task.knowledge_demand_id, exhausted],
        )
      } else {
        await client.query(
          `UPDATE demand_topics topic
              SET state = 'active', next_eligible_at = now(),
                  updated_at = now()
             FROM knowledge_demand_topic_memberships membership
            WHERE membership.knowledge_demand_id = $1
              AND membership.demand_topic_id = topic.id`,
          [task.knowledge_demand_id],
        )
      }
    }
    const activeSource = await client.query<{
      active_source_id: string | null
    }>(
      `SELECT active_source_id
       FROM pipeline_settings
       WHERE singleton`,
    )
    const completion = {
      inserted_sources: insertedIds.length,
      duplicate_sources: duplicates,
      reused_sources: reused.sourceIds.length,
      reused_fragments: reused.fragmentCount,
      reopened_candidates: reused.candidateCount,
      preflight_rejected_sources:
        [...preflightFailures.values()].reduce((sum, count) => sum + count, 0),
      preflight_failures: Object.fromEntries(preflightFailures),
      active_source_id: activeSource.rows[0]?.active_source_id ?? null,
      rejection_reason: input.rejection_reason ?? null,
      ...(task.knowledge_demand_id ? {
        searched_source_urls: safeSources.map((source) => source.canonical_url)
      } : {})
    }
    await recordPipelineTransition(client, {
      scope: 'source',
      fromStage: 'discover',
      toStage: 'acquire',
      count: insertedIds.length,
      kind: 'progress',
      taskId: task.id
    })
    await recordPipelineTransition(client, {
      scope: 'source',
      fromStage: 'discover',
      toStage: 'analyze',
      count: reused.fragmentCount,
      kind: 'progress',
      taskId: task.id
    })
    await completeTask(client, task, completion)
    return completion
  })
  await ensurePipelineWork(database)
  return result
}

export async function submitDemandDiagnosis(
  database: Database,
  input: z.infer<typeof demandDiagnosisSubmissionSchema>,
): Promise<Record<string, unknown>> {
  const diagnosis = demandDiagnosisAgentArtifactSchema.parse(input.diagnosis)
  const prepared = await withTransaction(database, async (client) => {
    await client.query('SET TRANSACTION READ ONLY')
    const task = await findPipelineLeaseSnapshot(
      client,
      input.pipeline_task_id,
      input.lease_token,
    )
    if (!task) throw new Error('PIPELINE_LEASE_INVALID')
    if (task.task_type !== 'demand_diagnosis' || !task.knowledge_demand_id) {
      throw new Error('PIPELINE_TASK_TYPE_INVALID')
    }
    const selected = await client.query<{
      id: string
      question: string
      tool_name: string
      context: Record<string, unknown>
      diagnosis_version: string
      domain_id: string
    }>(
      `SELECT id, question, tool_name, context, diagnosis_version, domain_id
         FROM knowledge_demands WHERE id = $1`,
      [task.knowledge_demand_id],
    )
    const demand = selected.rows[0]
    if (!demand) throw new Error('KNOWLEDGE_DEMAND_NOT_FOUND')

    const fallbackParts = demand.domain_id === 'technical-operations'
      ? []
      : decomposeNetworkQuestion(demand.question)
    const fallback = {
      answers: [],
      answerStatus: 'unknown' as const,
      coverage: fallbackParts.map((part) => ({
        capability: part.capability,
        label: part.label,
        status: 'missing' as const,
        answer_refs: []
      }))
    }
    if (demand.domain_id === 'technical-operations') {
      return { demand, fallbackParts, replay: fallback }
    }

    // Stop the server query before the client query deadline. Replay is
    // advisory here, and a timeout can still leave a genuine gap to research.
    await client.query('SAVEPOINT demand_coverage_replay')
    await client.query("SET LOCAL statement_timeout = '8s'")
    try {
      const replay = await replayDemandCoverage(client, demand, diagnosis)
      return { demand, fallbackParts, replay }
    } catch {
      await client.query('ROLLBACK TO SAVEPOINT demand_coverage_replay')
      return { demand, fallbackParts, replay: fallback }
    }
  })

  const result = await withTransaction(database, async (client) => {
    const task = await assertPipelineLease(
      client,
      input.pipeline_task_id,
      input.lease_token,
    )
    if (task.task_type !== 'demand_diagnosis' || !task.knowledge_demand_id) {
      throw new Error('PIPELINE_TASK_TYPE_INVALID')
    }
    const demandResult = await client.query<{ id: string; demand_count: number }>(
      `SELECT id, demand_count
         FROM knowledge_demands
        WHERE id = $1
          AND question = $2 AND tool_name = $3 AND context = $4::jsonb
          AND diagnosis_version = $5 AND domain_id = $6
        FOR UPDATE`,
      [task.knowledge_demand_id, prepared.demand.question, prepared.demand.tool_name,
        JSON.stringify(prepared.demand.context), prepared.demand.diagnosis_version,
        prepared.demand.domain_id],
    )
    const demand = demandResult.rows[0]
    if (!demand || task.knowledge_demand_id !== prepared.demand.id) {
      throw new Error('DEMAND_DIAGNOSIS_INPUT_CHANGED')
    }

    const identity = diagnosticTopicIdentity(diagnosis, prepared.fallbackParts)
    const topic = await client.query<{ id: string; created: boolean }>(
      `INSERT INTO demand_topics (
         topic_key, topic_slug, scope, request_count,
         unique_demand_count, priority_score
       ) VALUES ($1, $2, $3::jsonb, $4, 1, least(1000, 1 + ln(1 + $4)))
       ON CONFLICT (topic_key) DO UPDATE SET
         state = 'active',
         next_eligible_at = least(demand_topics.next_eligible_at, now()),
         updated_at = now()
       RETURNING id, (xmax = 0) AS created`,
      [
        identity.topicKey,
        identity.topicSlug,
        JSON.stringify(identity.scope),
        Math.max(1, demand.demand_count),
      ],
    )
    const topicRow = topic.rows[0]!
    const topicId = topicRow.id
    const membership = await client.query<{ created: boolean }>(
      `INSERT INTO knowledge_demand_topic_memberships (
         knowledge_demand_id, demand_topic_id, missing_capabilities
       ) VALUES ($1, $2, $3)
       ON CONFLICT (knowledge_demand_id, demand_topic_id) DO UPDATE SET
         missing_capabilities = excluded.missing_capabilities
       RETURNING (xmax = 0) AS created`,
      [demand.id, topicId, diagnosis.missing_capabilities],
    )
    if (membership.rows[0]?.created) {
      await client.query(
        `UPDATE demand_topics
            SET request_count = CASE
                  WHEN $2::boolean THEN request_count
                  ELSE least(2147483647, request_count + $3::integer)
                END,
                priority_score = least(1000, greatest(
                  priority_score,
                  1 + ln(1 + CASE
                    WHEN $2::boolean THEN request_count
                    ELSE least(2147483647, request_count + $3::integer)
                  END)
                )),
                unique_demand_count = (
              SELECT count(*)::int
                FROM knowledge_demand_topic_memberships
               WHERE demand_topic_id = $1
            ), updated_at = now()
          WHERE id = $1`,
        [topicId, topicRow.created, Math.max(1, demand.demand_count)],
      )
    }

    const replay = prepared.replay
    const firstRevisionRef = replay.answers[0]?.revision_ref ?? null
    const canCloseFromReplay =
      diagnosis.answer_status === 'complete' && diagnosis.missing_capabilities.length === 0 &&
      diagnosis.subquestions.every((part) => part.status === 'covered') &&
      replay.answerStatus === 'complete' && firstRevisionRef !== null

    await client.query(
      `INSERT INTO knowledge_demand_diagnostics (
         knowledge_demand_id, pipeline_task_id, diagnosis_version, status,
         failure_class, answer_status, canonical_context, subquestions,
         existing_coverage, missing_capabilities, search_expansions,
         document_roles, recommended_action, reasoning_summary,
         replay_result, artifact_hash
       ) VALUES (
         $1, $2, $3, 'completed', $4, $5, $6::jsonb, $7::jsonb,
         $8::jsonb, $9, $10, $11, $12, $13, $14::jsonb, $15
       )`,
      [
        demand.id,
        task.id,
        prepared.demand.diagnosis_version,
        diagnosis.failure_class,
        diagnosis.answer_status,
        JSON.stringify(diagnosis.canonical_context),
        JSON.stringify(diagnosis.subquestions),
        JSON.stringify({ summary: diagnosis.existing_coverage_summary }),
        diagnosis.missing_capabilities,
        diagnosis.search_expansions,
        diagnosis.document_roles,
        diagnosis.recommended_action,
        diagnosis.reasoning_summary,
        JSON.stringify({
          answer_status: replay.answerStatus,
          coverage: replay.coverage,
          answer_refs: replay.answers.map((answer) => answer.revision_ref)
        }),
        sha256Label(JSON.stringify(diagnosis))
      ],
    )

    let acceptedExisting = false
    if (canCloseFromReplay) {
      const closed = await client.query(
        `UPDATE knowledge_demands demand
            SET status = 'published', diagnosis_status = 'completed',
                diagnosis_task_id = NULL, canonical_context = $2::jsonb,
                replay_status = 'complete', replayed_at = now(),
                result_revision_id = revision.id,
                result_release_id = active.release_id,
                last_error_code = NULL, completed_at = now(),
                last_seen_at = now()
           FROM knowledge_revisions revision
           JOIN active_knowledge_state matching ON matching.revision_id = revision.id
           CROSS JOIN active_release active
          WHERE demand.id = $1 AND revision.public_ref = $3`,
        [demand.id, JSON.stringify(diagnosis.canonical_context), firstRevisionRef],
      )
      acceptedExisting = (closed.rowCount ?? 0) > 0
    }
    const replayStatus = canCloseFromReplay && !acceptedExisting ? 'unknown' : replay.answerStatus
    if (acceptedExisting) {
      await client.query(
        `UPDATE demand_topics SET state = 'resolved', completed_at = now(),
                updated_at = now()
          WHERE id = $1
            AND NOT EXISTS (
              SELECT 1 FROM knowledge_demand_topic_memberships membership
              JOIN knowledge_demands other
                ON other.id = membership.knowledge_demand_id
             WHERE membership.demand_topic_id = $1
               AND other.status <> 'published'
            )`,
        [topicId],
      )
    } else {
      await client.query(
        `UPDATE knowledge_demands
            SET status = 'queued', diagnosis_status = 'completed',
                diagnosis_task_id = NULL, canonical_context = $2::jsonb,
                replay_status = $3, replayed_at = now(),
                last_error_code = NULL, next_retry_at = now(),
                last_seen_at = now()
          WHERE id = $1`,
        [demand.id, JSON.stringify(diagnosis.canonical_context), replayStatus],
      )
    }
    const completion = {
      answer_status: replayStatus,
      topic: identity.topicSlug,
      reused_existing_knowledge: acceptedExisting,
      missing_capabilities: replay.coverage
        .filter((part) => part.status === 'missing')
        .map((part) => part.capability)
    }
    await completeTask(client, task, completion)
    return completion
  })
  await ensurePipelineWork(database)
  return result
}

export async function submitCandidateAnalysis(
  database: Database,
  input: z.infer<typeof candidateAnalysisSubmissionSchema>,
): Promise<Record<string, unknown>> {
  const result = await withTransaction(database, async (client) => {
    const task = await assertPipelineLease(
      client,
      input.pipeline_task_id,
      input.lease_token,
    )
    if (task.task_type !== 'fragment_analysis') {
      throw new Error('PIPELINE_TASK_TYPE_INVALID')
    }
    const allowedFragmentIds = new Set(
      (
        Array.isArray(task.payload['fragments'])
          ? task.payload['fragments']
          : []
      ).flatMap((fragment) =>
        fragment &&
        typeof fragment === 'object' &&
        'id' in fragment &&
        typeof fragment.id === 'string'
          ? [fragment.id]
          : [],
        ),
    )
    const reservedFragments = await client.query<{
      id: string
      content_hash: string
      processing_run_id: string
    }>(
      `SELECT id, content_hash, processing_run_id
       FROM source_fragments
       WHERE id = ANY($1::uuid[])
         AND reservation_task_id = $2`,
      [[...allowedFragmentIds], task.id],
    )
    if (
      reservedFragments.rows.length !== allowedFragmentIds.size
    ) {
      throw new Error('PIPELINE_FRAGMENT_RESERVATION_INVALID')
    }
    const trustedFragmentHashes = new Map(
      reservedFragments.rows.map((fragment) => [
        fragment.id,
        fragment.content_hash
      ]),
    )
    const fragmentRuns = new Map(
      reservedFragments.rows.map((fragment) => [
        fragment.id,
        fragment.processing_run_id
      ]),
    )
    const sourceIdentity = pipelineSourcePayloadSchema.parse(task.payload)
    const insertedIds: string[] = []
    let demandIrrelevantCandidates = 0
    for (const submission of input.candidates) {
      if (!allowedFragmentIds.has(submission.fragment_id)) {
        throw new Error('PIPELINE_FRAGMENT_NOT_IN_TASK')
      }
      const unboundCandidate = enforceKnowledgeRisk(
        pipelineCandidatePayloadSchema.parse(submission.candidate),
      )
      const evidence = unboundCandidate.provenance[0]!
      const candidate = {
        ...unboundCandidate,
        provenance: [{
          url: sourceIdentity.canonical_url,
          ...(sourceIdentity.source_ref
            ? { source_ref: sourceIdentity.source_ref }
            : {}),
          ...(sourceIdentity.source_kind
            ? { source_kind: sourceIdentity.source_kind }
            : {}),
          document_type: sourceIdentity.document_type,
          title: sourceIdentity.title.slice(0, 240),
          ...(sourceIdentity.document_version
            ? { document_version: sourceIdentity.document_version }
            : {}),
          ...(sourceIdentity.document_date
            ? { document_date: sourceIdentity.document_date }
            : {}),
          verified_at: unboundCandidate.last_verified_at,
          content_hash:
            trustedFragmentHashes.get(submission.fragment_id)!,
          evidence_fragment: evidence.evidence_fragment,
          evidence_role: 'primary' as const
        }]
      }
      const serialized = JSON.stringify(candidate)
      const inserted = await client.query<{
        id: string
        inserted: boolean
        processing_run_id: string | null
      }>(
        `INSERT INTO knowledge_candidates (
           pipeline_task_id,
           source_fragment_id,
           processing_run_id,
           stable_key,
           payload,
           content_hash,
           status,
           dangerous,
           confidence,
           quality_score
         )
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, 'verified', $7, $8, $9)
         ON CONFLICT (content_hash) DO UPDATE SET
           updated_at = knowledge_candidates.updated_at
         RETURNING id, (xmax = 0) AS inserted, processing_run_id`,
        [
          task.id,
          submission.fragment_id,
          fragmentRuns.get(submission.fragment_id),
          candidate.stable_key,
          serialized,
          sha256Label(serialized),
          candidate.dangerous,
          candidate.confidence,
          candidate.quality_score
        ],
      )
      if (inserted.rows[0]) {
        await client.query(
          `INSERT INTO knowledge_candidate_occurrences (
             knowledge_candidate_id, processing_run_id, source_fragment_id,
             occurrence_kind, content_hash
           ) VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT DO NOTHING`,
          [
            inserted.rows[0].id,
            fragmentRuns.get(submission.fragment_id),
            submission.fragment_id,
            inserted.rows[0].inserted ? 'created' : 'exact_duplicate',
            sha256Label(serialized)
          ],
        )
        if (inserted.rows[0].inserted) insertedIds.push(inserted.rows[0].id)
      }
    }
    const submittedFragmentIds = [
      ...new Set(input.candidates.map((entry) => entry.fragment_id))
    ]
    const rejectedFragmentIds = [
      ...new Set(input.rejected_fragments.map((entry) => entry.fragment_id))
    ]
    const dispositionFragmentIds = [
      ...new Set((input.fragment_dispositions ?? []).map((entry) => entry.fragment_id))
    ]
    for (const fragmentId of rejectedFragmentIds) {
      if (!allowedFragmentIds.has(fragmentId)) {
        throw new Error('PIPELINE_FRAGMENT_NOT_IN_TASK')
      }
    }
    const handledFragmentIds = new Set([
      ...submittedFragmentIds,
      ...rejectedFragmentIds,
      ...dispositionFragmentIds
    ])
    if (
      handledFragmentIds.size !== allowedFragmentIds.size ||
      [...allowedFragmentIds].some((id) => !handledFragmentIds.has(id))
    ) {
      throw new Error('PIPELINE_ANALYSIS_INCOMPLETE')
    }
    const continuedFragmentIds = new Set((input.fragment_dispositions ?? [])
      .filter((entry) => entry.disposition !== 'non_knowledge')
      .map((entry) => entry.fragment_id))
    const completedCandidateFragmentIds = submittedFragmentIds.filter((id) =>
      !continuedFragmentIds.has(id)
    )
    await client.query(
      `UPDATE source_fragments
          SET status = 'analyzed',
              disposition = 'knowledge_extracted',
              disposition_reason = 'knowledge_extracted',
              reservation_task_id = NULL,
              updated_at = now()
        WHERE id = ANY($1::uuid[])
          AND reservation_task_id = $2`,
      [completedCandidateFragmentIds, task.id],
    )
    if (rejectedFragmentIds.length > 0) {
      await client.query(
        `UPDATE source_fragments
            SET status = 'analyzed',
                disposition = 'non_knowledge',
                disposition_reason = 'other_non_operational',
                disposition_detail = 'Legacy extractor no-candidate disposition.',
                reservation_task_id = NULL,
                updated_at = now()
          WHERE id = ANY($1::uuid[])
            AND reservation_task_id = $2`,
        [rejectedFragmentIds, task.id],
      )
    }
    for (const disposition of input.fragment_dispositions ?? []) {
      await client.query(
        `UPDATE source_fragments
            SET status = CASE
                  WHEN $3 = 'non_knowledge' THEN 'analyzed'
                  ELSE 'queued'
                END,
                disposition = $3,
                disposition_reason = $4,
                disposition_detail = $5,
                reservation_task_id = NULL,
                updated_at = now()
          WHERE id = $1
            AND reservation_task_id = $2`,
        [
          disposition.fragment_id,
          task.id,
          disposition.disposition,
          disposition.reason,
          disposition.detail ?? null
        ],
      )
    }
    const affectedRunIds = [...new Set(
      [...fragmentRuns.values()].filter((id): id is string => Boolean(id)),
    )]
    if (affectedRunIds.length > 0) {
      await client.query(
        `UPDATE source_processing_runs run
            SET status = CASE
                  WHEN EXISTS (
                    SELECT 1 FROM knowledge_candidates candidate
                     WHERE candidate.processing_run_id = run.id
                       AND candidate.status IN (
                         'analyzed', 'verified', 'deep_review', 'quarantined'
                       )
                  ) THEN 'auditing'
                  ELSE 'completed'
                END,
                completed_at = CASE
                  WHEN NOT EXISTS (
                    SELECT 1 FROM knowledge_candidates candidate
                     WHERE candidate.processing_run_id = run.id
                       AND candidate.status IN (
                         'analyzed', 'verified', 'deep_review', 'quarantined'
                       )
                  ) THEN now() ELSE NULL END,
                counters = counters || jsonb_build_object(
                  'candidates_created', (
                    SELECT count(*)::int FROM knowledge_candidate_occurrences occurrence
                     WHERE occurrence.processing_run_id = run.id
                  ),
                  'open_fragments', (
                    SELECT count(*)::int FROM source_fragments fragment
                     WHERE fragment.processing_run_id = run.id
                       AND (fragment.disposition IS NULL OR fragment.disposition IN (
                         'continuation_required', 'targeted_retry'
                       ))
                  )
                ),
                updated_at = now()
          WHERE run.id = ANY($1::uuid[])
            AND NOT EXISTS (
              SELECT 1 FROM source_fragments fragment
               WHERE fragment.processing_run_id = run.id
                 AND (fragment.disposition IS NULL OR fragment.disposition IN (
                   'continuation_required', 'targeted_retry'
                 ))
            )`,
        [affectedRunIds],
      )
    }
    const completion = {
      candidates_created: insertedIds.length,
      demand_irrelevant_candidates_ignored: demandIrrelevantCandidates,
      fragments_analyzed: completedCandidateFragmentIds.length,
      fragments_requeued: continuedFragmentIds.size,
      fragments_without_candidates:
        rejectedFragmentIds.length + dispositionFragmentIds.length,
      rejection_reasons: input.rejected_fragments.map((entry) => ({
        fragment_id: entry.fragment_id,
        reason: entry.reason
      }))
    }
    await recordPipelineTransition(client, {
      scope: 'record',
      fromStage: 'analyze',
      toStage: 'verify',
      count: insertedIds.length,
      kind: 'progress',
      taskId: task.id
    })
    await completeTask(client, task, completion)
    return completion
  })
  await ensurePipelineWork(database)
  return result
}

export function getDeterministicRiskDisposition(
  candidate: z.infer<typeof pipelineCandidatePayloadSchema>,
): {
  decision: 'conflict' | 'deep_review'
  finding: string
} | null {
  void candidate
  return null
}

/**
 * Publication retains its own invariant, but the same structural and Domain
 * Pack checks belong in Verify too. Discovering a malformed payload only at
 * publication wastes a release slot and sends an otherwise repairable record
 * through an avoidable extra Deep Review cycle.
 */
export function getDeterministicPublicationPreflightDisposition(
  unparsedCandidate: unknown,
): {
  decision: 'deep_review'
  finding: string
} | null {
  try {
    const candidate = enforceKnowledgeRisk(
      candidateKnowledgeSchema.parse(unparsedCandidate),
    )
    const networkDomainPack = getNetworkDomainPack()
    const packCandidate = networkDomainPack.candidateSchema.parse(candidate)
    const packValidation = networkDomainPack.validateCandidate(packCandidate)
    if (!packValidation.valid) {
      return {
        decision: 'deep_review',
        finding: `Deterministic publication preflight rejected the Domain Pack payload. ${packValidation.issues.map(issue => issue.message).join(' ')}`,
      }
    }
    enforceCoreCandidatePolicy(
      networkDomainPack.toCoreCandidate(packCandidate),
    )
    return null
  } catch {
    return {
      decision: 'deep_review',
      finding:
        'Deterministic publication preflight rejected the candidate payload.',
    }
  }
}

async function getDeterministicCandidateDisposition(
  client: DatabaseClient,
  unparsedCandidate: unknown,
): Promise<{
  decision: 'conflict' | 'deep_review'
  finding: string
} | null> {
  const candidate = pipelineCandidatePayloadSchema.parse(unparsedCandidate)
  const riskDisposition = getDeterministicRiskDisposition(candidate)
  if (riskDisposition) return riskDisposition

  const publicationPreflight =
    getDeterministicPublicationPreflightDisposition(candidate)
  if (publicationPreflight) return publicationPreflight

  try {
    if (candidate.version_min) normalizeVendorVersion(candidate.version_min)
    if (candidate.version_max) normalizeVendorVersion(candidate.version_max)
  } catch {
    return {
      decision: 'deep_review',
      finding:
        'Deterministic version validation could not normalize the declared scope.'
    }
  }

  const context = await client.query<{ existing_kind: string | null }>(
    `SELECT (
       SELECT ki.kind FROM knowledge_items ki WHERE ki.stable_key = $1
     ) AS existing_kind`,
    [candidate.stable_key],
  )
  const state = context.rows[0]
  if (state?.existing_kind && state.existing_kind !== candidate.kind) {
    return {
      decision: 'conflict',
      finding:
        'The stable key already exists with a different knowledge kind.'
    }
  }
  return null
}

export async function submitCandidateVerification(
  database: Database,
  config: AppConfig,
  input: z.infer<typeof candidateVerificationSubmissionSchema>,
  researcherId: string,
): Promise<Record<string, unknown>> {
  const result = await withTransaction(database, async (client) => {
    const task = await assertPipelineLease(
      client,
      input.pipeline_task_id,
      input.lease_token,
    )
    if (task.task_type !== 'candidate_verification') {
      throw new Error('PIPELINE_TASK_TYPE_INVALID')
    }
    const allowedCandidateIds = new Set(
      (
        Array.isArray(task.payload['candidates'])
          ? task.payload['candidates']
          : []
      ).flatMap((candidate) =>
        candidate &&
        typeof candidate === 'object' &&
        'id' in candidate &&
        typeof candidate.id === 'string'
          ? [candidate.id]
          : [],
      ),
    )
    const counts = {
      verified: 0,
      rejected: 0,
      conflict: 0,
      deep_review: 0,
      requeued: 0
    }
    if (task.payload['audit_mode'] === 'fidelity') {
      // Publication may overlap this audit. Acquire all rows in the same order
      // before per-decision updates or compensating release activation.
      await lockCandidateRows(client, [...allowedCandidateIds])
      const actualRun = await client.query<{ id: string; model: string }>(
        `SELECT id, model FROM agent_runs WHERE pipeline_task_id = $1 ORDER BY started_at DESC LIMIT 1`, [task.id])
      const verifierModel = actualRun.rows[0]?.model ?? 'legacy-unknown'
      const qualityProfileKey = String(task.payload['quality_profile_key'] ?? 'pipeline-v2-default')
      const profile = await ensureFidelityExecutionProfile(client, qualityProfileKey, String(task.payload['quality_extraction_model'] ?? 'legacy-unknown'))
      const completed = new Set<string>()
      const publishedRejections: string[] = []
      let checkedCount = 0
      let materialErrorCount = 0
      let forcedFullBatchesAfterError: number | null = null
      for (const decision of input.decisions) {
        if (!allowedCandidateIds.has(decision.candidate_id)) {
          throw new Error('PIPELINE_CANDIDATE_NOT_IN_TASK')
        }
        const reserved = await client.query<{
          processing_run_id: string | null
          status: string
        }>(
          `SELECT processing_run_id, status
             FROM knowledge_candidates
            WHERE id = $1 AND fidelity_task_id = $2
              AND fidelity_status = 'checking'
            FOR UPDATE`,
          [decision.candidate_id, task.id],
        )
        if (!reserved.rows[0]) {
          throw new Error('PIPELINE_CANDIDATE_RESERVATION_INVALID')
        }
        const passed = decision.decision === 'verified'
        if (!passed && decision.decision === 'rejected' &&
            reserved.rows[0].status === 'published') {
          publishedRejections.push(decision.candidate_id)
        }
        await client.query(
          `INSERT INTO candidate_verifications (
             knowledge_candidate_id, pipeline_task_id, decision,
             confidence, quality_score, findings, verified_by, review_type
           ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, 'fidelity')`,
          [
            decision.candidate_id,
            task.id,
            passed ? 'verified' : 'deep_review',
            decision.confidence,
            decision.quality_score,
            JSON.stringify(decision.findings),
            researcherId
          ],
        )
        await client.query(
          `UPDATE knowledge_candidates
              SET fidelity_status = $3,
                  fidelity_task_id = NULL,
                  fidelity_checked_at = now(),
                  status = CASE WHEN $4::boolean THEN status ELSE 'deep_review' END,
                  resolution_reason = CASE WHEN $4::boolean THEN resolution_reason
                    ELSE $5 END,
                  resolution_code = CASE WHEN $4::boolean THEN resolution_code
                    ELSE 'fidelity_targeted_repair' END,
                  next_review_at = CASE WHEN $4::boolean THEN next_review_at
                    ELSE now() END,
                  updated_at = now()
            WHERE id = $1 AND fidelity_task_id = $2`,
          [
            decision.candidate_id,
            task.id,
            passed ? 'passed' : 'repair',
            passed,
            decision.findings.join('; ').slice(0, 2_000) ||
              'Fidelity audit requested a targeted repair.'
          ],
        )
        await client.query(
          `INSERT INTO pipeline_quality_checks (
             profile_id, processing_run_id, pipeline_task_id, stage, status,
             error_categories, material_error, coverage_count, model, findings, agent_run_id, extraction_model, extraction_reasoning_effort
           ) VALUES (
             $1, $2, $3, 'extract_fidelity', $4, $5::text[], $6, 1,
             $8, $7::jsonb, $9, $10, $11
           )`,
          [
            profile.id,
            reserved.rows[0].processing_run_id,
            task.id,
            passed ? 'passed' : 'repair',
            passed ? [] : ['fidelity_mismatch'],
            !passed,
            JSON.stringify(decision.findings), verifierModel, actualRun.rows[0]?.id ?? null,
            task.payload['quality_extraction_model'] ?? null, task.payload['quality_extraction_reasoning_effort'] ?? null
          ],
        )
        checkedCount += 1
        if (!passed) {
          materialErrorCount += 1
          forcedFullBatchesAfterError = 20
        } else if (forcedFullBatchesAfterError !== null) {
          forcedFullBatchesAfterError = Math.max(
            0,
            forcedFullBatchesAfterError - 1,
          )
        }
        completed.add(decision.candidate_id)
        if (passed) counts.verified += 1
        else counts.deep_review += 1
      }
      const omitted = [...allowedCandidateIds].filter((id) => !completed.has(id))
      if (omitted.length > 0) {
        await client.query(
          `UPDATE knowledge_candidates
              SET fidelity_status = 'pending', fidelity_task_id = NULL,
                  updated_at = now()
            WHERE id = ANY($1::uuid[]) AND fidelity_task_id = $2`,
          [omitted, task.id],
        )
        counts.requeued = omitted.length
      }
      await deactivatePublishedCandidates(
        client,
        publishedRejections,
        `Fidelity QA exclusion from task ${task.id}`,
      )
      await completeTask(client, task, counts)
      if (checkedCount > 0) {
        await client.query(
          `UPDATE pipeline_quality_profiles
              SET checked_count = checked_count + $2,
                  material_error_count = material_error_count + $3,
                  forced_full_batches_remaining = CASE
                    WHEN $4::int IS NOT NULL THEN $4
                    ELSE greatest(0, forced_full_batches_remaining - $2)
                  END,
                  sample_percent = CASE
                    WHEN checked_count + $2 >= 1000
                     AND (material_error_count + $3)::numeric /
                       (checked_count + $2) < 0.01
                     AND CASE
                       WHEN $4::int IS NOT NULL THEN $4
                       ELSE greatest(
                         0,
                         forced_full_batches_remaining - $2
                       )
                     END = 0
                    THEN 10 ELSE 100 END,
                  updated_at = now()
            WHERE id = $1`,
          [
            profile.id,
            checkedCount,
            materialErrorCount,
            forcedFullBatchesAfterError,
          ],
        )
      }
      return counts
    }
    for (const decision of input.decisions) {
      if (!allowedCandidateIds.has(decision.candidate_id)) {
        throw new Error('PIPELINE_CANDIDATE_NOT_IN_TASK')
      }
      const candidate = await client.query<{
        dangerous: boolean
        payload: unknown
      }>(
        `SELECT dangerous, payload
         FROM knowledge_candidates
         WHERE id = $1
           AND verification_task_id = $2
           AND status = 'analyzed'
         FOR UPDATE`,
        [decision.candidate_id, task.id],
      )
      if (!candidate.rows[0]) {
        throw new Error('PIPELINE_CANDIDATE_RESERVATION_INVALID')
      }
      const deterministicDisposition =
        decision.decision === 'verified'
          ? await getDeterministicCandidateDisposition(
              client,
              candidate.rows[0].payload,
            )
          : null
      const finalDecision = deterministicDisposition?.decision ?? decision.decision
      counts[finalDecision] += 1
      await client.query(
        `INSERT INTO candidate_verifications (
           knowledge_candidate_id,
           pipeline_task_id,
           decision,
           confidence,
           quality_score,
           findings,
           verified_by,
           review_type
         )
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, 'standard')`,
        [
          decision.candidate_id,
          task.id,
          finalDecision,
          decision.confidence,
          decision.quality_score,
          JSON.stringify([
            ...decision.findings,
            ...(
              deterministicDisposition
                ? [deterministicDisposition.finding]
                : []
            )
          ]),
          researcherId
        ],
      )
      await client.query(
        `UPDATE knowledge_candidates
            SET status = $2,
                confidence = $3,
                quality_score = $4,
                verification_task_id = NULL,
                resolution_reason = CASE
                  WHEN $2 = 'deep_review'
                  THEN $6
                  ELSE resolution_reason
                END,
                resolution_code = CASE
                  WHEN $2 = 'deep_review'
                  THEN CASE
                    WHEN $7::boolean THEN 'context_validation'
                    ELSE 'standard_unresolved'
                  END
                  ELSE resolution_code
                END,
                next_review_at = CASE
                  WHEN $2 = 'deep_review' THEN now()
                  ELSE next_review_at
                END,
                updated_at = now()
          WHERE id = $1
            AND verification_task_id = $5`,
        [
          decision.candidate_id,
          finalDecision,
          decision.confidence,
          decision.quality_score,
          task.id,
          deterministicDisposition?.finding ??
            decision.findings.join('; ').slice(0, 2_000) ??
            'Standard verification requested automatic deep review.',
          Boolean(deterministicDisposition)
        ],
      )
    }
    const omitted = [...allowedCandidateIds].filter(
      (id) => !input.decisions.some((entry) => entry.candidate_id === id),
    )
    if (omitted.length > 0) {
      await client.query(
        `UPDATE knowledge_candidates
            SET verification_task_id = NULL,
                updated_at = now()
          WHERE id = ANY($1::uuid[])
            AND verification_task_id = $2`,
        [omitted, task.id],
      )
      const retryBatchSize = Math.max(
        1,
        Math.floor(allowedCandidateIds.size / 2),
      )
      const leasedCandidates = Array.isArray(task.payload['candidates'])
        ? task.payload['candidates']
        : []
      const omittedSet = new Set(omitted)
      const retryCandidates = leasedCandidates.filter((candidate) =>
        candidate &&
        typeof candidate === 'object' &&
        'id' in candidate &&
        typeof candidate.id === 'string' &&
        omittedSet.has(candidate.id),
      )
      for (let offset = 0; offset < retryCandidates.length; offset += retryBatchSize) {
        const candidates = retryCandidates.slice(offset, offset + retryBatchSize)
        const ids = candidates.flatMap((candidate) =>
          candidate && typeof candidate === 'object' && 'id' in candidate &&
          typeof candidate.id === 'string' ? [candidate.id] : [],
        )
        const retryTaskId = await insertTask(client, {
          type: 'candidate_verification',
          stage: 'verify',
          priority: aiPriorities.verify,
          dedupeKey: `verify-retry:${task.id}:${sha256Label(ids.join(','))}`,
          coverageTargetId: task.coverage_target_id,
          sourceId: task.source_candidate_id,
          knowledgeDemandId: task.knowledge_demand_id,
          payload: { ...task.payload, candidates }
        })
        if (!retryTaskId) continue
        await client.query(
          `UPDATE knowledge_candidates
              SET verification_task_id = $1, updated_at = now()
            WHERE id = ANY($2::uuid[])
              AND status = 'analyzed'
              AND verification_task_id IS NULL`,
          [retryTaskId, ids],
        )
        counts.requeued += ids.length
      }
    }
    await client.query(
      `UPDATE source_fragments sf
          SET status = 'verified',
              updated_at = now()
        WHERE sf.id IN (
          SELECT DISTINCT kc.source_fragment_id
          FROM knowledge_candidates kc
          WHERE kc.id = ANY($1::uuid[])
            AND kc.source_fragment_id IS NOT NULL
            AND kc.status = 'verified'
        )
          AND NOT EXISTS (
            SELECT 1
            FROM knowledge_candidates outstanding
            WHERE outstanding.source_fragment_id = sf.id
              AND outstanding.status = 'analyzed'
          )`,
      [[...allowedCandidateIds]],
    )
    await recordPipelineTransitions(client, [
      {
        scope: 'record',
        fromStage: 'verify',
        toStage: 'ready',
        count: counts.verified,
        kind: 'progress',
        taskId: task.id
      },
      {
        scope: 'record',
        fromStage: 'verify',
        toStage: 'deep_low',
        count: counts.deep_review,
        kind: 'escalation',
        taskId: task.id
      },
      {
        scope: 'record',
        fromStage: 'verify',
        toStage: 'rejected',
        count: counts.rejected,
        kind: 'terminal',
        taskId: task.id
      },
      {
        scope: 'record',
        fromStage: 'verify',
        toStage: 'conflict',
        count: counts.conflict,
        kind: 'terminal',
        taskId: task.id
      }
    ])
    await completeTask(client, task, counts)
    return counts
  })
  await ensurePipelineWork(database)
  return result
}

export async function submitCandidateDeepReview(
  database: Database,
  config: AppConfig,
  input: z.infer<typeof candidateDeepReviewSubmissionSchema>,
  researcherId: string,
): Promise<Record<string, unknown>> {
  const result = await withTransaction(database, async (client) => {
    const task = await assertPipelineLease(
      client,
      input.pipeline_task_id,
      input.lease_token,
    )
    if (task.task_type !== 'candidate_deep_review') {
      throw new Error('PIPELINE_TASK_TYPE_INVALID')
    }
    const reviewMode = deepReviewModeFromTask(task)
    const reviewPass = reviewMode === 'medium' ? 'medium' : 'low'
    const reviewType =
      reviewMode === 'low' ? 'deep_low' : 'deep_medium'
    const allowedCandidateIds = new Set(
      (
        Array.isArray(task.payload['candidates'])
          ? task.payload['candidates']
          : []
      ).flatMap((candidate) =>
        candidate &&
        typeof candidate === 'object' &&
        'id' in candidate &&
        typeof candidate.id === 'string'
          ? [candidate.id]
          : [],
      ),
    )
    const counts = {
      verified: 0,
      rejected: 0,
      conflict: 0,
      escalated_to_medium: 0,
      quarantined: 0,
      manual_exception: 0
    }
    const configuredBatchLimit = Number(task.payload['batch_limit'])
    const maximumBatchLimit = reviewMode === 'medium' ? 4 : 8
    const taskBatchLimit = Number.isInteger(configuredBatchLimit)
      ? Math.min(maximumBatchLimit, Math.max(1, configuredBatchLimit))
      : Math.min(maximumBatchLimit, Math.max(1, allowedCandidateIds.size))
    let cohortResolutionCode = typeof task.payload['resolution_code'] ===
      'string'
      ? task.payload['resolution_code']
      : null
    for (const decision of input.decisions) {
      if (!allowedCandidateIds.has(decision.candidate_id)) {
        throw new Error('PIPELINE_CANDIDATE_NOT_IN_TASK')
      }
      const selected = await client.query<{
        payload: unknown
        dangerous: boolean
        resolution_reason: string | null
        resolution_code: string | null
      }>(
        `SELECT payload, dangerous, resolution_reason, resolution_code
         FROM knowledge_candidates
         WHERE id = $1
           AND deep_review_task_id = $2
           AND status = 'deep_review'
         FOR UPDATE`,
        [decision.candidate_id, task.id],
      )
      const row = selected.rows[0]
      if (!row) {
        throw new Error('PIPELINE_CANDIDATE_RESERVATION_INVALID')
      }

      // Tasks created before batch metadata was added remain valid after an
      // application rollout. Read the server-owned candidate code as a
      // compatibility fallback rather than silently skipping recovery.
      cohortResolutionCode ??= row.resolution_code

      let candidatePayload = row.payload
      let repairedPayloadHash: string | null = null
      let validationFinding: string | null = null
      if (decision.repaired_candidate) {
        try {
          const repaired = applyDeepReviewRepair(
            row.payload,
            decision.repaired_candidate as Record<string, unknown>,
          )
          candidatePayload = repaired
          repairedPayloadHash = sha256Label(JSON.stringify(repaired))
        } catch {
          validationFinding =
            'The repaired candidate did not satisfy the Domain Pack schema or risk contract.'
        }
      }

      let requestedDecision = decision.decision
      if (requestedDecision === 'verified' && !validationFinding) {
        const deterministic = await getDeterministicCandidateDisposition(
          client,
          candidatePayload,
        )
        if (deterministic?.decision === 'conflict') {
          requestedDecision = 'conflict'
          validationFinding = deterministic.finding
        } else if (deterministic) {
          requestedDecision = 'unresolved'
          validationFinding = deterministic.finding
        }
      }
      const parsedCandidate = pipelineCandidatePayloadSchema.safeParse(
        candidatePayload,
      )
      const dangerous = parsedCandidate.success
        ? enforceKnowledgeRisk(parsedCandidate.data).dangerous
        : row.dangerous
      if (
        requestedDecision === 'verified' &&
        (
          !parsedCandidate.success ||
          validationFinding
        )
      ) {
        requestedDecision = 'unresolved'
      }

      let finalStatus:
        | 'verified'
        | 'rejected'
        | 'conflict'
        | 'deep_review'
        | 'quarantined'
        | 'manual_exception'
      if (requestedDecision !== 'unresolved') {
        finalStatus = requestedDecision
      } else if (reviewPass === 'low') {
        finalStatus = automaticUnresolvedDisposition({
          reviewPass,
          dangerous,
          confidence: decision.confidence,
          todayManualExceptions: 0,
          manualExceptionDailyCap: 0
        })
      } else {
        const todayExceptions = await client.query<{ count: number }>(
          `SELECT count(*)::int AS count
           FROM knowledge_candidates
           WHERE status = 'manual_exception'
             AND updated_at >= date_trunc('day', now())`,
        )
        const cap = await client.query<{ cap: number }>(
          `SELECT manual_exception_daily_cap AS cap
           FROM pipeline_settings
           WHERE singleton`,
        )
        finalStatus = automaticUnresolvedDisposition({
          reviewPass,
          dangerous,
          confidence: decision.confidence,
          todayManualExceptions: todayExceptions.rows[0]?.count ?? 0,
          manualExceptionDailyCap: cap.rows[0]?.cap ?? 3
        })
      }

      const findingText = [
        ...decision.findings,
        ...(validationFinding ? [validationFinding] : [])
      ]
      await client.query(
        `INSERT INTO candidate_verifications (
           knowledge_candidate_id,
           pipeline_task_id,
           decision,
           confidence,
           quality_score,
           findings,
           verified_by,
           review_type,
           repaired_payload_hash
         )
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9)`,
        [
          decision.candidate_id,
          task.id,
          finalStatus,
          decision.confidence,
          decision.quality_score,
          JSON.stringify(findingText),
          researcherId,
          reviewType,
          repairedPayloadHash
        ],
      )
      const serializedPayload = JSON.stringify(candidatePayload)
      await client.query(
        `UPDATE knowledge_candidates
            SET status = $2,
                payload = $3::jsonb,
                dangerous = $4,
                confidence = $5,
                quality_score = $6,
                deep_review_task_id = NULL,
                resolution_attempts = resolution_attempts + 1,
                resolution_reason = $7,
                resolution_code = coalesce(
                  resolution_code,
                  'deep_unresolved'
                ),
                next_review_at = CASE
                  WHEN $2 = 'deep_review'
                  THEN now()
                  ELSE NULL
                END,
                deep_review_batch_limit = 8,
                technical_retry_count = 0,
                last_technical_failure_code = NULL,
                updated_at = now()
          WHERE id = $1
            AND deep_review_task_id = $8`,
        [
          decision.candidate_id,
          finalStatus,
          serializedPayload,
          dangerous,
          decision.confidence,
          decision.quality_score,
          findingText.join('; ').slice(0, 4_000) ||
            row.resolution_reason ||
            'Deep review could not resolve the candidate.',
          task.id
        ],
      )
      if (finalStatus === 'deep_review') {
        counts.escalated_to_medium += 1
      } else {
        counts[finalStatus] += 1
      }
    }

    const omitted = [...allowedCandidateIds].filter(
      (id) => !input.decisions.some(
        (decision) => decision.candidate_id === id,
      ),
    )
    if (omitted.length > 0) {
      await client.query(
        `UPDATE knowledge_candidates
            SET status = 'deep_review',
                deep_review_task_id = NULL,
                resolution_reason =
                  'Deep reviewer omitted the leased candidate.',
                resolution_code = 'deep_reviewer_omitted',
                next_review_at = now(),
                deep_review_batch_limit =
                  greatest(1, deep_review_batch_limit / 2),
                technical_retry_count =
                  least(20, technical_retry_count + 1),
                last_technical_failure_code = 'deep_reviewer_omitted',
                updated_at = now()
          WHERE id = ANY($1::uuid[])
            AND deep_review_task_id = $2`,
        [omitted, task.id],
      )
      if (reviewMode === 'low') {
        counts.escalated_to_medium += omitted.length
      }
    }
    if (omitted.length === 0) {
      const recoveredBatchLimit = nextDeepReviewBatchLimitAfterCleanPass(
        taskBatchLimit,
        allowedCandidateIds.size,
      )
      if (recoveredBatchLimit > taskBatchLimit) {
        await client.query(
          `UPDATE knowledge_candidates candidate
              SET deep_review_batch_limit = $1,
                  updated_at = now()
             FROM pipeline_tasks candidate_task
            WHERE candidate.pipeline_task_id = candidate_task.id
              AND candidate_task.source_candidate_id IS NOT DISTINCT FROM $2::uuid
              AND candidate.status IN ('deep_review', 'quarantined')
              AND candidate.deep_review_task_id IS NULL
              AND candidate.deep_review_batch_limit = $3
              AND coalesce(candidate.resolution_code, 'unspecified') =
                  coalesce($4::text, 'unspecified')
              AND (
                CASE WHEN $5 = 'low'
                  THEN candidate.resolution_attempts = 0
                ELSE candidate.resolution_attempts > 0
                END
              )`,
          [
            recoveredBatchLimit,
            task.source_candidate_id,
            taskBatchLimit,
            cohortResolutionCode,
            reviewMode,
          ],
        )
      }
    }
    if (task.source_candidate_id && counts.verified > 0) {
      await client.query(
        `UPDATE source_candidates
            SET status = 'verifying',
                completed_at = NULL,
                updated_at = now()
          WHERE id = $1
            AND status = 'completed_with_exceptions'`,
        [task.source_candidate_id],
      )
    }
    const fromStage = reviewMode === 'low' ? 'deep_low' : 'deep_medium'
    await recordPipelineTransitions(client, [
      {
        scope: 'record',
        fromStage,
        toStage: 'ready',
        count: counts.verified,
        kind: 'progress',
        taskId: task.id
      },
      {
        scope: 'record',
        fromStage,
        toStage: 'deep_medium',
        count: reviewMode === 'low' ? counts.escalated_to_medium : 0,
        kind: 'escalation',
        taskId: task.id
      },
      {
        scope: 'record',
        fromStage,
        toStage: 'rejected',
        count: counts.rejected,
        kind: 'terminal',
        taskId: task.id
      },
      {
        scope: 'record',
        fromStage,
        toStage: 'conflict',
        count: counts.conflict,
        kind: 'terminal',
        taskId: task.id
      },
      {
        scope: 'record',
        fromStage,
        toStage: 'quarantine',
        count: counts.quarantined,
        kind: 'terminal',
        taskId: task.id
      },
      {
        scope: 'record',
        fromStage,
        toStage: 'manual_exception',
        count: counts.manual_exception,
        kind: 'terminal',
        taskId: task.id
      }
    ])
    await completeTask(client, task, counts)
    return counts
  })
  await ensurePipelineWork(database)
  return result
}

export async function failPipelineTask(
  database: Database,
  input: z.infer<typeof pipelineFailureSchema>,
): Promise<Record<string, unknown>> {
  const result = await withTransaction(database, async (client) => {
    const task = await assertPipelineLease(
      client,
      input.pipeline_task_id,
      input.lease_token,
    )
    const terminalFailureCodes = new Set([
      'EXPERT_NO_VERIFIED_ANSWER',
      'PIPELINE_EXPLICIT_REJECTION',
      'SOURCE_POLICY_REJECTED',
      // These responses identify a permanently unavailable document. Retrying
      // the exact URL only burns a mechanical worker slot; the scheduler can
      // immediately select a replacement official source instead.
      'SOURCE_HTTP_404',
      'SOURCE_HTTP_410'
    ])
    const scopedPlatformFailure =
      task.task_type === 'candidate_deep_review' &&
      deepReviewModeFromTask(task) === 'medium' &&
      input.failure_code === 'CODEX_PROCESS_FAILED' &&
      isRetryableCodexPlatformArtifactFailure(input.failure_message)
    const retrying =
      !terminalFailureCodes.has(input.failure_code) &&
      (
        (task.attempts ?? 1) < 5 ||
        scopedPlatformFailure
      )
    const demandDisposition = demandFailureDisposition({
      hasDemand: task.knowledge_demand_id !== null,
      taskType: task.task_type,
      retrying
    })
    const reduceDeepReviewBatch =
      task.task_type === 'candidate_deep_review' &&
      shouldReduceDeepReviewBatchOnFailure(
        input.failure_code,
        input.failure_message,
      )
    await client.query(
      `UPDATE pipeline_tasks
          SET status = $4,
              failure_code = $2,
              failure_message = $3,
              claim_owner = NULL,
              lease_token_hash = NULL,
              lease_until = NULL,
              heartbeat_at = NULL,
              completed_at = CASE
                WHEN $4 = 'failed' THEN now()
                ELSE NULL
              END,
              available_at = CASE
                WHEN $4 = 'queued'
                  THEN now() + make_interval(
                    secs => least(60, greatest(2, attempts * attempts))
                  )
                ELSE available_at
              END,
              updated_at = now()
        WHERE id = $1`,
      [
        task.id,
        input.failure_code,
        input.failure_message,
        retrying ? 'queued' : 'failed'
      ],
    )
    if (task.knowledge_demand_id) {
      await client.query(
        `UPDATE knowledge_demands
            SET status = CASE
                  WHEN $5 = 'demand_diagnosis' AND $2 THEN 'diagnosing'
                  WHEN $5 = 'demand_diagnosis' THEN 'failed'
                  WHEN $7 = 'keep_processing' THEN 'processing'
                  WHEN NOT $2 THEN 'failed'
                  WHEN $5 = ANY($6::text[]) THEN 'discovering'
                  WHEN $5 = 'source_acquisition' THEN 'acquiring'
                  ELSE 'processing'
                END,
                discovery_task_id = CASE
                  WHEN $7 = 'restart_discovery' THEN NULL
                  WHEN $5 = ANY($6::text[]) AND $2 THEN $3
                  WHEN $5 = ANY($6::text[]) THEN NULL
                  ELSE discovery_task_id
                END,
                last_error_code = $4,
                diagnosis_status = CASE
                  WHEN $5 = 'demand_diagnosis' AND $2 THEN 'queued'
                  WHEN $5 = 'demand_diagnosis' THEN 'failed'
                  ELSE diagnosis_status
                END,
                diagnosis_task_id = CASE
                  WHEN $5 = 'demand_diagnosis' AND $2 THEN $3
                  WHEN $5 = 'demand_diagnosis' THEN NULL
                  ELSE diagnosis_task_id
                END,
                next_retry_at = CASE
                  WHEN $7 IN ('keep_processing', 'restart_discovery')
                    THEN now()
                  WHEN $2
                  THEN now()
                  ELSE now() + interval '15 minutes'
                END,
                last_seen_at = now()
          WHERE id = $1
            AND status <> 'published'`,
        [
          task.knowledge_demand_id,
          retrying,
          task.id,
          input.failure_code,
          task.task_type,
          ['source_discovery', 'source_refresh'],
          demandDisposition
        ],
      )
    }
    if (task.task_type === 'candidate_publication' && !retrying) {
      await client.query(
        `UPDATE knowledge_candidates
            SET publication_task_id = NULL,
                updated_at = now()
          WHERE publication_task_id = $1
            AND status = 'verified'`,
        [task.id],
      )
    }
    if (task.expert_task_id) {
      await client.query(
        `UPDATE expert_tasks
            SET status = $4,
                failure_code = $2,
                failure_message = $3,
                claim_owner = NULL,
                lease_token_hash = NULL,
                lease_until = NULL,
                heartbeat_at = NULL,
                completed_at = CASE
                  WHEN $4 = 'failed' THEN now()
                  ELSE NULL
                END,
                updated_at = now()
          WHERE id = $1
            AND status IN ('claimed', 'researching')`,
        [
          task.expert_task_id,
          input.failure_code,
          input.failure_message,
          retrying ? 'queued' : 'failed'
        ],
      )
    }
    // Record publication can overlap extraction from the same source. Its
    // retries must not reset that source to acquisition or fail its evidence.
    if (task.source_candidate_id && task.task_type !== 'candidate_publication') {
      const nonBlockingAiStage = nonBlockingAiTaskTypes.includes(
        task.task_type,
      )
      if (task.task_type === 'fragment_analysis') {
        await client.query(
          `UPDATE source_fragments
              SET status = CASE WHEN $2 THEN 'reserved' ELSE 'failed' END,
                  reservation_task_id = CASE WHEN $2 THEN $1 ELSE NULL END,
                  updated_at = now()
            WHERE reservation_task_id = $1
              AND status IN ('reserved', 'analyzing')`,
          [task.id, retrying],
        )
      }
      if (task.task_type === 'candidate_verification' && !retrying) {
        await client.query(
          `UPDATE knowledge_candidates
              SET status = 'deep_review',
                  verification_task_id = NULL,
                  resolution_code = 'verification_attempts_exhausted',
                  resolution_reason =
                    'Standard verification exhausted automatic retries.',
                  next_review_at = now(),
                  updated_at = now()
            WHERE verification_task_id = $1
              AND status = 'analyzed'`,
          [task.id],
        )
      }
      if (task.task_type === 'candidate_deep_review') {
        await client.query(
          `UPDATE knowledge_candidates
              SET status = 'deep_review',
                  deep_review_task_id = CASE WHEN $2 THEN $1 ELSE NULL END,
                  resolution_code = coalesce(
                    resolution_code,
                    'deep_process_failure'
                  ),
                  resolution_reason = $3,
                  next_review_at = CASE WHEN $2 THEN now()
                    ELSE now() + least(
                      interval '5 minutes',
                      interval '15 seconds' *
                        power(2, least(4, technical_retry_count))
                    )
                  END,
                  deep_review_batch_limit =
                    CASE WHEN $4::boolean
                      THEN greatest(1, deep_review_batch_limit / 2)
                      ELSE deep_review_batch_limit
                    END,
                technical_retry_count =
                  least(20, technical_retry_count + 1),
                last_technical_failure_code = $5,
                updated_at = now()
            WHERE deep_review_task_id = $1`,
          [
            task.id,
            retrying,
            input.failure_message,
            reduceDeepReviewBatch,
            input.failure_code
          ],
        )
      }
      if (nonBlockingAiStage) {
        await client.query(
          `UPDATE source_candidates
              SET status = 'analyzing',
                  failure_code = $2,
                  failure_message = $3,
                  updated_at = now()
            WHERE id = $1`,
          [
            task.source_candidate_id,
            input.failure_code,
            input.failure_message
          ],
        )
      } else if (retrying) {
        const retrySourceStatus: Partial<
          Record<PipelineTaskRow['task_type'], string>
        > = {
          source_acquisition: 'approved',
          source_conversion: 'acquired',
          source_chunking: 'converted',
          fragment_analysis: 'analyzing',
          candidate_verification: 'verifying',
          candidate_deep_review: 'verifying',
          source_publication: 'publishing',
          source_refresh: 'approved'
        }
        await client.query(
          `UPDATE source_candidates
              SET status = $2,
                  failure_code = $3,
                  failure_message = $4,
                  updated_at = now()
            WHERE id = $1`,
          [
            task.source_candidate_id,
            retrySourceStatus[task.task_type] ?? 'approved',
            input.failure_code,
            input.failure_message
          ],
        )
      } else {
        await client.query(
          `UPDATE source_candidates
              SET status = 'failed',
                  failure_code = $2,
                  failure_message = $3,
                  updated_at = now()
            WHERE id = $1`,
          [
            task.source_candidate_id,
            input.failure_code,
            input.failure_message
          ],
        )
        await client.query(
          `UPDATE pipeline_settings
              SET active_source_id = NULL,
                  updated_at = now(),
                  updated_by = 'pipeline-failure'
            WHERE singleton
              AND active_source_id = $1`,
          [task.source_candidate_id],
        )
      }
    }
    if (
      !retrying &&
      task.coverage_target_id &&
      ![
        'fragment_analysis',
        'candidate_verification',
        'candidate_deep_review'
      ].includes(task.task_type)
    ) {
      await client.query(
        `UPDATE coverage_targets
            SET status = 'failed',
                next_check_at = now(),
                updated_at = now()
          WHERE id = $1`,
        [task.coverage_target_id],
      )
    }
    await recordEvent(client, {
      taskId: task.id,
      sourceId: task.source_candidate_id,
      stage: task.stage,
      event: retrying ? 'retried' : 'failed',
      message: retrying
        ? `Stage returned to the queue: ${input.failure_message}`
        : input.failure_message,
      metadata: { failure_code: input.failure_code }
    })
    if (!retrying && task.processing_run_id) {
      await reconcileTerminalProcessingRunsWithClient(
        client,
        [task.processing_run_id],
      )
    }
    return {
      pipeline_task_id: task.id,
      status: retrying ? 'queued' : 'failed',
      retrying,
      failure_code: input.failure_code
    }
  })
  await ensurePipelineWork(database)
  return result
}

export async function submitTechnicalAnswer(database: Database, input: {pipeline_task_id:string;lease_token:string;artifact:unknown}) {
  const result=await withTransaction(database,async client=>{
    const task=await assertPipelineLease(client,input.pipeline_task_id,input.lease_token)
    if (!['technical_answer','technical_answer_review'].includes(task.task_type)) throw new Error('PIPELINE_TASK_TYPE_INVALID')
    const completion=await submitTechnicalArtifact(client,task,input.artifact,insertTask)
    await completeTask(client,task,completion)
    return completion
  })
  await ensurePipelineWork(database)
  return result
}

export async function publishTechnicalPipelineAnswer(database:Database,taskId:string,leaseToken:string) {
  return withTransaction(database,async client=>{
    const task=await assertPipelineLease(client,taskId,leaseToken)
    if (task.task_type!=='technical_answer_publication') throw new Error('PIPELINE_TASK_TYPE_INVALID')
    return publishTechnicalAnswer(client,task)
  })
}
