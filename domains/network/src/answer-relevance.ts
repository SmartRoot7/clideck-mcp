// Distinct feature names are evidence constraints, not merely FTS ranking terms.
// Keep network-specific vocabulary inside the domain pack.
const features = [
  'evpn', 'ospf', 'bgp', 'isis', 'macsec', 'conntrack', 'seg6local', 'srv6',
  'mptcp', 'nftables', 'flowtable', 'cake', 'mdb', 'mwan3', 'sqm',
  'https-dns-proxy', 'udp_segment', 'udp_gro', 'rss', 'syslog', 'vlan', 'tftp',
  'rp_filter', 'xdp'
] as const

function hasTerm(text: string, term: string): boolean {
  text = text.replace(/\bospfv?[23]\b/gi, 'ospf').replace(/\bis-is\b/gi, 'isis')
    .replace(/\breverse[\s-]+path[\s-]+filter(?:ing)?\b|\brp[_-]?filter\b|\brpf\b/gi, 'rp_filter')
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const suffix = ['vlan','flowtable'].includes(term) ? 's?' : ''
  return new RegExp(`(?:^|[^a-z0-9])${escaped}${suffix}(?=$|[^a-z0-9])`, 'i').test(text)
}

// A named script operator belongs to the editor's DSL, not to the device CLI.
export function namedDslOperators(question: string): string[] {
  const named = /\bdsl\s+operators?\s+[\x60'"]?([a-z][a-z0-9]*_[a-z0-9_]+)\b/i.exec(question)
  if (!named) return []
  const successor = /\b(?:in favor of|replaced by|renamed to|superseded by)\s+[\x60'"]?([a-z][a-z0-9]*_[a-z0-9_]+)\b/i.exec(question)
  return [named[1]!, ...(successor ? [successor[1]!] : [])].map(name => name.toLowerCase())
}

export function networkDemandFeatureTerms(question: string): string[] {
  return features.filter((term) => hasTerm(question, term))
}

// Retrieval hints only. An API reset token cannot establish boot-drive erasure.
export function flashArrayMediaPatterns(question: string): string[] {
  if (!/\b(?:FlashArray|Purity\/\/FA)\b/i.test(question) ||
      !/\b(?:factory[ -]reset\b|saniti[sz])/i.test(question) ||
      networkDemandFeaturePatterns(question).length > 0 ||
      !/\bboot[ -]+(?:drives?|devices?|media|ssds?)\b/i.test(question)) return []
  const terms = ['boot[ -]+(drives?|devices?|media|ssds?|disks?)', 'pure(hardware|drive|array)']
  if (/\bmodules?\b/i.test(question)) terms.push('(data|directflash|flash|nvram|cache)[ -]+modules?')
  if (/\bfactory[ -]reset\b/i.test(question)) terms.push('factory[ -]reset')
  if (/\bsaniti[sz]/i.test(question)) terms.push('saniti[sz][a-z]*|secure[ -]erase|certificates? of erasure')
  return terms.map(term => '(^|[^a-z0-9])(' + term + ')($|[^a-z0-9])')
}

export function networkAnswerMatchesFeatures(question: string, evidence: string): boolean {
  if (!namedDslOperators(question).every(name =>
    new RegExp(`\\b${name}\\b`, 'i').test(evidence))) return false
  return networkDemandFeatureTerms(question).every((term) => hasTerm(evidence, term))
}

export function networkDemandFeaturePatterns(question: string): string[] {
  const operators = namedDslOperators(question)
  if (operators.length) return operators.map(name => '(^|[^a-z0-9_])' + name + '($|[^a-z0-9_])')
  return networkDemandFeatureTerms(question).map((term) => {
    const expression = term === 'ospf' ? 'ospf(v?[23])?' : term === 'isis' ? 'is-?is'
      : term === 'rp_filter' ? '(rp[_-]?filter|rpf|reverse[[:space:]-]+path[[:space:]-]+filter(ing)?)'
      : ['vlan','flowtable'].includes(term) ? `${term}s?` : term
    return `(^|[^a-z0-9])${expression}($|[^a-z0-9])`
  })
}
