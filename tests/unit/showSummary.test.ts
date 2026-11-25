import { describe, expect, it } from 'vitest'
import { toShow } from '@/lib/episodes/toShow'

describe('toShow', () => {
  it('defaults the new fields', () => {
    const s = toShow({ id: 1, name: 'X', slug: 'x', onDemandSource: 'none' })
    expect(s).toMatchObject({ artworkShape: 'square', pageStyle: 'standard', heroPlayer: 'none' })
    expect(s.heroBannerUrl).toBeUndefined()
  })
  it('carries wide art, local style and a populated banner', () => {
    const s = toShow({ id: 1, name: 'X', slug: 'x', onDemandSource: 'none', artworkShape: 'wide', pageStyle: 'local', heroPlayer: 'youtube', heroBanner: { url: '/api/media/file/b.jpg' } })
    expect(s).toMatchObject({ artworkShape: 'wide', pageStyle: 'local', heroPlayer: 'youtube', heroBannerUrl: '/api/media/file/b.jpg' })
  })
})
