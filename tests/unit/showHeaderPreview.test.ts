import { describe, expect, it } from 'vitest'
import { showHeaderPreview } from '@/lib/shows/headerPreview'
import type { ShowSummary } from '@/lib/episodes/types'

const base: ShowSummary = { id: 1, name: 'Wake Up!', slug: 'wake-up', producedBy: 'ccm', onDemandSource: 'none', ewtnRecent: [], artworkShape: 'square', pageStyle: 'local', heroPlayer: 'none', mysteries: [], hosts: 'Jen & Ryan', description: 'Mornings on CCM.', artworkUrl: '/a.png' }

describe('showHeaderPreview', () => {
  it('Local Program: banner (artwork when empty), text, player, and the show form link', () => {
    expect(showHeaderPreview(base)).toEqual({ style: 'local', kicker: 'Local program', title: 'Wake Up!', hosts: 'Jen & Ryan', description: 'Mornings on CCM.', banner: '/a.png', player: null, warning: null, editHref: '/admin/collections/shows/1' })
    expect(showHeaderPreview({ ...base, heroBannerUrl: '/b.jpg' }).banner).toBe('/b.jpg')
    expect(showHeaderPreview({ ...base, heroPlayer: 'youtube', youtubePlaylistId: 'PL1' }, ['/still.jpg']).player).toMatchObject({ label: 'Watch Wake Up!', poster: ['/still.jpg'] })
    expect(showHeaderPreview({ ...base, heroPlayer: 'youtube', youtubePlaylistId: 'PL1' }).player!.src).toContain('videoseries?list=PL1')
    expect(showHeaderPreview({ ...base, heroPlayer: 'lightcast', lightcastVodId: '9' }).player!.src).toContain('lightcast.com')
  })
  it('warns when the chosen hero player has no ID to play', () => {
    expect(showHeaderPreview({ ...base, heroPlayer: 'youtube' })).toMatchObject({ player: null, warning: 'Hero player is YouTube playlist, but the YouTube playlist ID is empty.' })
    expect(showHeaderPreview({ ...base, heroPlayer: 'lightcast' })).toMatchObject({ player: null, warning: 'Hero player is Lightcast, but the Lightcast VOD ID is empty.' })
  })
  it('Standard shows: a plain title band, no banner or player', () => {
    expect(showHeaderPreview({ ...base, pageStyle: 'standard', heroPlayer: 'youtube', heroBannerUrl: '/b.jpg' })).toMatchObject({ style: 'standard', kicker: 'Show', banner: null, player: null, warning: null })
  })
})
