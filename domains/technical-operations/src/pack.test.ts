import { runDomainPackConformance } from '@clideck/domain-kit'
import { expect, it } from 'vitest'
import { conformanceFixture, domainPack } from './pack.js'
import { candidateSchema } from './schemas.js'
import { isTechnicalOperationsQuestion, technicalRequestContext, technicalSpanFilter, unrelatedExportResult } from './routing.js'

it('scopes curl connection filtering to HTTPS error 7 and broad references', () => {
  const filter = technicalSpanFilter('HTTPS curl: (7) Failed to connect')
  expect(filter).not.toBeNull()
  expect('https://curl.se/docs/sslcerts.html').not.toMatch(new RegExp(filter!.url,'i'))
  expect(technicalSpanFilter('Use curl 7.88 for HTTPS')).toBeNull()
  expect(technicalSpanFilter('Investigate curl error 77 for HTTPS')).toBeNull()
  expect(technicalSpanFilter('Investigate curl error 7 for FTP')).toBeNull()
  expect(technicalSpanFilter("On a Mac verifying our own public HTTPS site, curl returns code 7 Couldn't connect to server on port 443")).toEqual(filter)
  expect(technicalSpanFilter('HTTPS reachability when curl returns code 77')).toBeNull()
  expect(technicalSpanFilter('HTTPS curl returns code 7.88')).toBeNull()
  expect(technicalSpanFilter('FTP curl returns code 7')).toBeNull()
})

it('limits unnumbered curl HTTPS reachability filtering to the error index', () => {
  const question = 'Check HTTPS reachability with curl'
  const filter = technicalSpanFilter(question)!
  const url = new RegExp(filter.url,'i')
  expect('https://curl.se/libcurl/c/libcurl-errors.html#CURLE_OK').toMatch(url)
  expect('https://curl.se/docs/manpage.html').not.toMatch(url)
  expect('https://curl.se/docs/sslcerts.html').not.toMatch(url)
  const span = new RegExp(filter.span,'i')
  for (const code of ['CURLE_COULDNT_RESOLVE_HOST','CURLE_SSL_CONNECT_ERROR','CURLE_HTTP2_STREAM']) {
    expect(code).toMatch(span)
  }
  for (const code of ['CURLUE_NO_PORT','CURLHE_BADINDEX','CURLM_BAD_HANDLE','CURLE_TFTP_NOTFOUND']) {
    expect(code).not.toMatch(span)
  }
  expect(technicalSpanFilter('HTTPS reachability with Node.js')).toBeNull()
  expect(technicalSpanFilter('FTP reachability with curl')).toBeNull()
  expect(technicalSpanFilter(question + ' and libcurl')).toBeNull()
  expect(technicalSpanFilter(question + ' error 77')).toBeNull()
  expect(technicalSpanFilter('HTTPS ERR_CONNECTION_REFUSED in Chrome')).toEqual(filter)
  expect(technicalSpanFilter('FTP connection refused')).toBeNull()
  expect(technicalSpanFilter('HTTPS connection refused with libcurl')).toBeNull()
  expect(technicalSpanFilter('HTTPS connection refused with curl error 77')).toBeNull()
})

it('keeps a legacy Chrome product label out of macOS and component versions', () => {
  const question = 'Compare isolated Chrome on macOS with curl and Node'
  const raw = {operating_system:'macOS',vendor:'Google',version:'Chrome'}
  expect(technicalRequestContext(question,raw)).toEqual({operating_system:'macos',component:'chrome'})
  expect(technicalRequestContext(question,{...raw,operating_system_version:'27.0.1',component:'curl',component_version:'8'}))
    .toEqual({operating_system:'macos',operating_system_version:'27.0.1',component:'curl',component_version:'8'})
  expect(technicalRequestContext(question,{...raw,version:'27.0.1'})).toEqual({
    operating_system:'macos',operating_system_version:'27.0.1',component:'curl'
  })
})

it('retains the named Xcode release independently of the macOS host', () => {
  const host = {operating_system:'macOS',version:'27.0.1'}
  const q = 'Xcode 27.3 xcodebuild -exportArchive reports a connection error'
  expect(technicalRequestContext(q,host)).toEqual({
    operating_system:'macos',operating_system_version:'27.0.1',component:'xcode',component_version:'27.3'
  })
  expect(technicalRequestContext('On macOS 27.0.1 with Xcode 27.2, official xcodebuild upload failed',host))
    .toMatchObject({component:'xcode',component_version:'27.2'})
  expect(technicalRequestContext('Xcode 27.3 macOS 27.0.1, exportArchive TestFlight only error',host))
    .toEqual(technicalRequestContext(q,host))
  expect(technicalRequestContext(q,{...host,component:'Xcode',component_version:'27.3.1'}))
    .toMatchObject({component:'xcode',component_version:'27.3.1'})
  expect(technicalRequestContext(q,{...host,component:'curl'})).not.toHaveProperty('component_version')
  expect(technicalRequestContext('An Xcode Organizer upload completed with warnings',{
    operating_system:'macOS',model:'Xcode Organizer',version:'27.3'
  })).not.toHaveProperty('component_version')
  for (const other of ['Chrome sign-in prior to Xcode 27.3 upload', 'Xcode 27.3 beta 2 upload',
    'Xcode 27.3.1.2 exportArchive', 'Xcode 27.3 and Xcode 27.2 comparison']) {
    expect(technicalRequestContext(other,host)).not.toHaveProperty('component_version')
  }
})

it('keeps Rive export requirements when requested or targeted for research', () => {
  const q = 'Xcode 27.3 macOS 27.0.1, exportArchive TestFlight only error'
  const part = {capability:'diagnose-a-rive-export-connection-refusal',status:'misrouted',search_terms:[]}
  expect(unrelatedExportResult(q,part)).toBe(true)
  expect(unrelatedExportResult(q+' compared with Rive export',part)).toBe(false)
  expect(unrelatedExportResult(q,{...part,status:'missing'})).toBe(false)
  expect(unrelatedExportResult(q,{...part,search_terms:['Rive export']})).toBe(false)
})

it('passes Domain Kit conformance', () => {
  expect(runDomainPackConformance(domainPack,conformanceFixture).passed).toBe(true)
})
it('keeps an OS version separate from a library version without a device catalogue', () => {
  expect(technicalRequestContext('Python huggingface_hub downloads on macOS',{
    operating_system:'macOS',version:'27.0.1',component_version:'1.32.0'
  })).toEqual({operating_system:'macos',operating_system_version:'27.0.1',component:'huggingface-hub',component_version:'1.32.0'})
  expect(technicalRequestContext('Inspect Node.js fetch errors',{operating_system:'Linux',version:'6.8'})).not.toHaveProperty('component_version')
})
it('keeps the Microsoft Graph product version out of the OS scope', () => {
  const graph = { vendor: 'Microsoft', product: 'Microsoft Graph', version: 'v1.0' }
  expect(technicalRequestContext('Autopilot import', graph)).toEqual({
    component: 'microsoft-graph', component_version: 'v1.0'
  })
  expect(technicalRequestContext('Autopilot import', {
    ...graph, operating_system: 'Windows', version: '11', component_version: 'beta'
  })).toEqual({operating_system:'windows',operating_system_version:'11',component:'microsoft-graph',component_version:'beta'})
  expect(technicalRequestContext('Autopilot import', {
    component:'Microsoft Graph', operating_system_version:'v1.0'
  })).toEqual({component:'microsoft-graph',operating_system_version:'v1.0'})
})
it('requires source-backed core provenance without publishing the private request', () => {
  expect(conformanceFixture.candidate.payload).not.toHaveProperty('question')
  expect(candidateSchema.safeParse({...conformanceFixture.candidate,provenance:[]}).success).toBe(false)
})
it('routes explicit software diagnostics while preserving network hardware questions', () => {
  expect(isTechnicalOperationsQuestion('Inspect Node.js fetch failures',{operating_system:'Linux'})).toBe(true)
  expect(isTechnicalOperationsQuestion('Diagnose Python huggingface_hub downloads',{operating_system:'macOS'})).toBe(true)
  expect(isTechnicalOperationsQuestion('Inspect MACsec rekey on Linux',{operating_system:'Linux'})).toBe(false)
  expect(isTechnicalOperationsQuestion('Configure IOS XE BGP with Python',{operating_system:'IOS XE'},true)).toBe(false)
  expect(isTechnicalOperationsQuestion('Write a poem about a bird',{})).toBe(false)
})

it('retains risk and source scope in the core projection', () => {
  const core=domainPack.toCoreCandidate(conformanceFixture.candidate)
  expect(core.context).toEqual({component:'fixture-runtime',component_version:'1'})
  expect(core.provenance).toEqual(conformanceFixture.candidate.provenance)
  expect(core.risk_level).toBe('safe_read_only')
})

it('rejects an OS version copied into a different component context', () => {
  const candidate={...conformanceFixture.candidate,context:{component:'fixture-runtime',component_version:'27'}}
  expect(domainPack.validateCandidate(candidate)).toMatchObject({valid:false,issues:[expect.objectContaining({code:'UNDOCUMENTED_VERSION_CONTEXT'})]})
})

it('does not relabel a Darwin kernel version as a macOS product version', () => {
  expect(technicalRequestContext('Inspect Node.js on Darwin',{operating_system:'Darwin',version:'24.6.0'})).toMatchObject({operating_system:'darwin',operating_system_version:'24.6.0'})
})
