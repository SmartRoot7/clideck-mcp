import { contextSchema, type PackContext } from './schemas.js'

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}
function osName(value: string): string {
  return /^(?:mac\s*os(?:\s*x)?|macos|osx)$/i.test(value) ? 'macos' : value.toLowerCase()
}
const components: ReadonlyArray<readonly [string, RegExp]> = [
  ['huggingface-hub', /\b(?:huggingface[_-]hub|hugging\s*face|hf_hub|xet-read-token)\b/i],
  ['openai-api', /\b(?:openai\s+api|openai[_-]python|openai[_-]node)\b/i],
  ['mlx', /\bmlx\b/i], ['pnpm', /\bpnpm\b/i], ['npm', /\bnpm\b/i],
  ['git', /\bgit\b/i], ['docker', /\bdocker\b/i],
  ['tailscale', /\btailscale\b/i], ['curl', /\bcurl\b/i],
  ['openssh', /\bopenssh\b/i], ['systemd', /\bsystemd\b/i],
  ['nodejs', /\bnode(?:\.?js)?\b/i], ['python', /\bpython(?:3)?\b/i],
  ['dotnet', /\b(?:dotnet|asp\.net|csharp)\b|\.NET\b/],
  ['pip', /\bpip(?:3)?\b/i], ['uv', /\buv\s+(?:pip|sync|run|venv|lock)\b/i],
  ['cloudflared', /\bcloudflared\b/i]
]
export function technicalComponent(question: string): string | undefined {
  return components.find(([, pattern]) => pattern.test(question))?.[0]
}

// Scope only broad reference indexes, leaving dedicated guides eligible.
export function technicalSpanFilter(question: string) {
  const curlCodes = [...question.matchAll(/\bcurl(?:\s+(?:error|exit code|returns\s+code))?[\s:]+[(]?(\d+)\b(?![.]\d)/gi)]
  if (/\bhttps\b/i.test(question) && curlCodes.some(match => match[1] === '7')) {
    // The curl manuals mix unrelated protocols and hundreds of other codes.
    const terms = [
      'CURLE_COULDNT_(CONNECT|RESOLVE_HOST|RESOLVE_PROXY)', 'failed to connect', 'could not resolve',
      'CURLINFO_(NAMELOOKUP_TIME|CONNECT_TIME|APPCONNECT_TIME)(_T)?', 'CURLINFO_(PRIMARY_IP|OS_ERRNO|PROXY_ERROR)',
      'time_(namelookup|connect|appconnect|total)', 'remote_ip', 'exitcode', 'errormsg',
      'proxy', 'noproxy', 'dns', 'resolve', 'ipv4', 'ipv6', 'connect-timeout', 'retry', 'retry-connrefused',
      'write-out', 'verbose', 'trace', 'certificate verification', 'macos',
    ]
    return {
      url: '^https://curl[.]se/(docs/manpage|libcurl/c/(libcurl-errors|curl_easy_getinfo))[.]html([?#]|$)',
      span: '(^|[^a-z0-9])(' + terms.join('|') + ')($|[^a-z0-9])',
    }
  }
  const curlReachability = /\bcurl\b/i.test(question) && /\breachability\b/i.test(question)
  const refused = /\b(?:err_)?connection[ _-](?:refusals?|refused)\b/i.test(question)
  if (/\bhttps\b/i.test(question) && (curlReachability || refused)
      && !/\b(?:libcurl|CURL[A-Z]*_\w+|ftp|tftp|smtp|imap|pop3|sftp|scp)\b/i.test(question)
      && curlCodes.length === 0) {
    const codes = [
      'OK', 'UNSUPPORTED_PROTOCOL', 'URL_MALFORMAT', 'COULDNT_(CONNECT|RESOLVE_HOST|RESOLVE_PROXY)',
      'HTTP[23](_STREAM)?', 'HTTP_RETURNED_ERROR', 'PARTIAL_FILE', 'WRITE_ERROR', 'OPERATION_TIMEDOUT',
      'SSL_[A-Z_]+', 'PEER_FAILED_VERIFICATION', 'TOO_MANY_REDIRECTS', 'GOT_NOTHING', 'SEND_ERROR',
      'RECV_ERROR', 'PROXY', 'QUIC_CONNECT_ERROR', 'AUTH_ERROR', 'ECH_REQUIRED',
    ]
    return {
      url: '^https://curl[.]se/libcurl/c/libcurl-errors[.]html([?#]|$)',
      span: '(^|[^a-z0-9])CURLE_(' + codes.join('|') + ')($|[^a-z0-9])',
    }
  }
  if (!/\b(?:intel\s+amt|mei|pthi)\b/i.test(question)) return null
  const terms = ['amt', 'mei[0-9x]*', 'pthi', 'heci', 'management engine', 'active management technology']
  if (/\b(?:bios|firmware[-_ ]attributes|reset_bios)\b/i.test(question)) {
    terms.push('bios[-_ ](factory[-_ ])?(reset|defaults)', 'firmware[-_ ]attributes', 'reset[-_ ]bios')
  }
  return {
    url: '^https://([a-z0-9-]+[.])*kernel[.]org/([^/]+/)*admin-guide/abi-(testing|stable)(-files)?[.]html([?#]|$)',
    span: '(^|[^a-z0-9])(' + terms.join('|') + ')($|[^a-z0-9])',
  }
}

export function isTechnicalOperationsQuestion(
  question: string,
  context: Record<string, unknown>,
  hasNetworkHardwareContext = false,
): boolean {
  if (context['learning_domain_id'] === 'technical-operations') return true
  const operatingSystem = text(context['operating_system']) ?? text(context['operating_system_slug'])
  if (operatingSystem && ['macos','darwin'].includes(osName(operatingSystem))) return true
  if (hasNetworkHardwareContext) return false
  // Explicit network operations retain their established version/context path.
  if (/\b(?:bgp|ospf|evpn|vxlan|macsec|ethtool|junos|ios[- ]?xe|catalyst|fortigate|arista)\b/i.test(question)) return false
  if (technicalComponent(question)) return true
  return Boolean(operatingSystem && /^(?:linux|ubuntu|debian)$/i.test(operatingSystem) &&
    /\b(?:process|filesystem|file system|systemd|shell|bash|zsh|sleep|suspend|package manager|journalctl)\b/i.test(question))
}

function xcodeUploadVersion(question: string): string | undefined {
  const subject = question.replace(/^On\s+(?:macOS\s+\d+(?:\.\d+){1,2}\s+with\s+)?/i, '')
  const release = /^Xcode\s+(\d+\.\d+(?:\.\d+)?)(?=(?:,?\s+(?:on\s+)?macOS\s+\d+(?:\.\d+){1,2})?,?\s+(?:official\s+)?(?:xcodebuild|exportArchive|distribution|upload|Organizer)\b)/i.exec(subject)
  if (!release || /\bXcode\s+\d/i.test(subject.slice(release[0].length))) return undefined
  return /\b(?:exportArchive|upload|distribution)\b/i.test(subject) ? release[1] : undefined
}

// A misrouted result can still describe a real user requirement. Only discard
// the unrelated Rive export when the diagnosis has no search for it.
export function unrelatedExportResult(question: string, part: {
  capability: string; status?: string; search_terms?: string[]
}): boolean {
  return part.status === 'misrouted' && part.search_terms?.length === 0 &&
    /\brive-export\b/i.test(part.capability) && !/\brive\b/i.test(question) && Boolean(xcodeUploadVersion(question))
}

/** Convert the legacy device-context envelope without treating OS version as
 * the version of a Python library, runtime, CLI or API. */
export function technicalRequestContext(
  question: string,
  raw: Record<string, unknown> = {},
): PackContext {
  // Migration 049 supplies a routing slug even when the request had no OS.
  const slug = text(raw['operating_system_slug'])
  const os = text(raw['operating_system']) ?? (slug === 'technical' ? undefined : slug)
  const product = text(raw['product'])
  const graph = product && /^microsoft[ _-]graph$/i.test(product) ? 'microsoft-graph' : undefined
  const version = text(raw['version'])
  // A legacy macOS request can name the browser in the generic version slot.
  const chrome = os && osName(os) === 'macos' && /^(?:google )?chrome$/i.test(version ?? '')
    && /\bchrome\b/i.test(question) ? 'chrome' : undefined
  // Only bind a release named on the upload tool itself. The legacy version
  // still belongs to the host, even when the model says "Xcode Organizer".
  const uploadVersion = xcodeUploadVersion(question)
  const component = text(raw['component']) ?? graph ?? chrome ?? (uploadVersion ? 'xcode' : technicalComponent(question))
  const graphVersion = !os && graph && !text(raw['component']) ? version : undefined
  return contextSchema.parse(Object.fromEntries(Object.entries({
    operating_system: os ? osName(os) : undefined,
    operating_system_version: text(raw['operating_system_version']) ?? (graphVersion || chrome ? undefined : version),
    component: component ? (technicalComponent(component) ?? component.toLowerCase().replace(/[ _]+/g,'-')) : undefined,
    component_version: text(raw['component_version']) ?? graphVersion ?? (component?.toLowerCase() === 'xcode' ? uploadVersion : undefined),
    shell_environment: text(raw['shell_environment'])?.toLowerCase()
  }).filter(([, value]) => value !== undefined)))
}
