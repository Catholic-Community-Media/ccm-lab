import { describe, expect, it } from 'vitest'
import { toEpisodeSource } from '@/lib/episodes/toEpisodeSource'

const ep = { id: 7, title: 'Wake Up! 11/6/2026', publishedAt: '2026-11-06T14:04:00.000Z', audioUrl: 'https://mcdn.podbean.com/x.mp3', artworkUrl: 'https://pbcdn1.podbean.com/a.jpg', show: { name: 'Wake Up!', slug: 'wake-up' } }

describe('toEpisodeSource', () => {
  it('maps an audio episode', () => {
    expect(toEpisodeSource(ep)).toEqual({ kind: 'episode', id: 'ep-7', url: ep.audioUrl, title: ep.title, artwork: ep.artworkUrl, showName: 'Wake Up!' })
  })
  it('returns null without audio (video-only or Lightcast)', () => {
    expect(toEpisodeSource({ ...ep, audioUrl: undefined })).toBeNull()
  })
})
