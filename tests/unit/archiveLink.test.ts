import { describe, expect, it } from 'vitest'
import { archiveLink } from '@/lib/shows/archiveLink'
import type { ShowSummary } from '@/lib/episodes/types'

const base: ShowSummary = { id: 1, name: 'X', slug: 'x', producedBy: 'ccm', onDemandSource: 'none', mysteries: [], ewtnRecent: [], artworkShape: 'square', pageStyle: 'standard', heroPlayer: 'none' }

describe('archiveLink', () => {
  it('prefers the EWTN show page', () => {
    expect(archiveLink({ ...base, producedBy: 'ewtn', ewtnSlug: 'called-to-communion', externalUrl: 'https://e.com' })).toEqual({
      href: 'https://www.ewtn.com/radio/shows/called-to-communion', label: 'Episodes & more from EWTN →',
    })
  })
  it('podbean needs an external URL', () => {
    expect(archiveLink({ ...base, onDemandSource: 'podbean', externalUrl: 'https://p.com/' })).toEqual({ href: 'https://p.com/', label: 'Full archive on Podbean →' })
    expect(archiveLink({ ...base, onDemandSource: 'podbean' })).toBeUndefined()
  })
  it('youtube needs a playlist id', () => {
    expect(archiveLink({ ...base, onDemandSource: 'youtube', youtubePlaylistId: 'PL1' })).toEqual({ href: 'https://www.youtube.com/playlist?list=PL1', label: 'More on YouTube →' })
    expect(archiveLink({ ...base, onDemandSource: 'youtube' })).toBeUndefined()
  })
  it('national with an external URL', () => {
    expect(archiveLink({ ...base, producedBy: 'ewtn', externalUrl: 'https://n.com' })).toEqual({ href: 'https://n.com', label: 'More from EWTN →' })
  })
  it('names the actual network on the national fallback link', () => {
    const nat = { ...base, producedBy: 'ewtn' as const, externalUrl: 'https://n.com' }
    expect(archiveLink({ ...nat, network: { name: 'EWTN', slug: 'ewtn' } })?.label).toBe('More from EWTN →')
    expect(archiveLink({ ...nat, network: { name: 'Ave Maria Radio', slug: 'ave-maria-radio' } })?.label).toBe('More from Ave Maria Radio →')
  })
  it('falls back to the network website when the show has no link', () => {
    expect(archiveLink({ ...base, producedBy: 'other', network: { name: 'Relevant Radio', slug: 'relevant', website: 'https://relevantradio.com' } })).toEqual({ href: 'https://relevantradio.com', label: 'More from Relevant Radio →' })
    expect(archiveLink({ ...base, producedBy: 'other', network: { name: 'Relevant Radio', slug: 'relevant' } })).toBeUndefined()
  })
  it("gives an 'other' show with no network no link", () => {
    expect(archiveLink({ ...base, producedBy: 'other', externalUrl: 'https://x.com' })).toBeUndefined()
  })
  it('ignores a stray ewtnSlug on a non-EWTN show', () => {
    expect(archiveLink({ ...base, producedBy: 'other', network: { name: 'Ave Maria Radio', slug: 'ave-maria-radio' }, ewtnSlug: 'x', externalUrl: 'https://a.com' })).toEqual({ href: 'https://a.com', label: 'More from Ave Maria Radio →' })
  })
  it('otherwise undefined', () => {
    expect(archiveLink(base)).toBeUndefined()
    expect(archiveLink({ ...base, externalUrl: 'https://l.com' })).toBeUndefined()
  })
})
