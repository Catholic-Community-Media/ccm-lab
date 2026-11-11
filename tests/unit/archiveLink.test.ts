import { describe, expect, it } from 'vitest'
import { archiveLink } from '@/lib/shows/archiveLink'
import type { ShowSummary } from '@/lib/episodes/types'

const base: ShowSummary = { id: 1, name: 'X', slug: 'x', kind: 'local', onDemandSource: 'none', mysteries: [], ewtnRecent: [] }

describe('archiveLink', () => {
  it('prefers the EWTN show page', () => {
    expect(archiveLink({ ...base, kind: 'national', ewtnSlug: 'called-to-communion', externalUrl: 'https://e.com' })).toEqual({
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
    expect(archiveLink({ ...base, kind: 'national', externalUrl: 'https://n.com' })).toEqual({ href: 'https://n.com', label: 'More about this program →' })
  })
  it('otherwise undefined', () => {
    expect(archiveLink(base)).toBeUndefined()
    expect(archiveLink({ ...base, externalUrl: 'https://l.com' })).toBeUndefined()
  })
})
