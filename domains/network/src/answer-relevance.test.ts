import { describe, expect, it } from 'vitest'
import { flashArrayMediaPatterns, networkAnswerMatchesFeatures, networkDemandFeatureTerms, networkDemandFeaturePatterns } from './answer-relevance.js'

describe('network learning evidence constraints', () => {
  it('keeps FlashArray media selection separate from recovery, other devices and named features', () => {
    expect(flashArrayMediaPatterns('FlashArray boot SSD recovery via USB')).toEqual([])
    expect(flashArrayMediaPatterns('Sanitize controller boot drives on a switch')).toEqual([])
    expect(flashArrayMediaPatterns('FlashArray boot media factory reset syslog events')).toEqual([])
    expect(flashArrayMediaPatterns('Purity//FA boot devices and sanitisation')).not.toEqual([])
  })
  it('rejects feature substitution and preserves plural and protocol aliases', () => {
    expect(networkAnswerMatchesFeatures('Inspect EVPN DF election', 'OSPFv3 interface priority')).toBe(false)
    expect(networkAnswerMatchesFeatures('Inspect VLAN configuration', 'Allowed VLANs on a trunk')).toBe(true)
    expect(networkDemandFeatureTerms('Check IS-IS and OSPFv3 neighbors')).toEqual(['ospf','isis'])
    expect(networkAnswerMatchesFeatures('Inspect MACsec state', 'remacsec-test')).toBe(false)
    expect(new RegExp(networkDemandFeaturePatterns('Inspect VLAN config')[0]!, 'i').test('Allowed VLANs')).toBe(true)
    expect(new RegExp(networkDemandFeaturePatterns('Inspect OSPFv3 state')[0]!, 'i').test('OSPFv3 interface')).toBe(true)
  })
  it('keeps DSL operator evidence separate from device vocabulary', () => {
    const question = 'Legacy DSL operator edge_backup retired in favor of switch_recovery?'
    const patterns = networkDemandFeaturePatterns(question)
    expect(patterns).toHaveLength(2)
    expect(new RegExp(patterns[0]!, 'i').test('old_edge_backup')).toBe(false)
    expect(networkAnswerMatchesFeatures(question, 'Legacy operator backup commands')).toBe(false)
    expect(networkAnswerMatchesFeatures(question, 'edge_backup and switch_recovery_v2')).toBe(false)
    expect(networkAnswerMatchesFeatures(question, 'edge_backup replaced by switch_recovery')).toBe(true)
    expect(networkDemandFeaturePatterns('Inspect DSL line statistics on port_one')).toEqual([])
  })
  it('requires all explicitly requested features', () => {
    expect(networkAnswerMatchesFeatures('Inspect nftables flowtable offload', 'nftables rules')).toBe(false)
    expect(networkAnswerMatchesFeatures('Inspect nftables flowtable offload', 'nftables flowtable counters')).toBe(true)
  })
  it('distinguishes reverse path filtering from reverse-path forwarding and retains RPF aliases', () => {
    expect(networkAnswerMatchesFeatures('Identify Linux reverse path filtering mode', 'Permit established reverse-path connections')).toBe(false)
    expect(networkAnswerMatchesFeatures('Identify Linux reverse path filtering mode', 'Read net.ipv4.conf.eth0.rp_filter')).toBe(true)
    expect(networkAnswerMatchesFeatures('Inspect RPF mode', 'Reverse-path filtering settings')).toBe(true)
    expect(networkDemandFeatureTerms('Inspect XDP redirect failures')).toEqual(['xdp'])
  })
})
