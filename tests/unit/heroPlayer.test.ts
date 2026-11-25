import { describe, expect, it } from 'vitest'
import { heroPlayerEmbed } from '@/lib/shows/heroPlayer'

const base = { name: 'Wake Up!', youtubePlaylistId: 'PLabc_123', lightcastVodId: '98765' }
describe('heroPlayerEmbed', () => {
  it('YouTube playlist → nocookie videoseries embed', () => {
    expect(heroPlayerEmbed({ ...base, heroPlayer: 'youtube' })).toEqual({
      src: 'https://www.youtube-nocookie.com/embed/videoseries?list=PLabc_123&autoplay=1', title: 'Wake Up! playlist', label: 'Watch Wake Up!' })
  })
  it('Lightcast → VOD player', () => {
    expect(heroPlayerEmbed({ ...base, heroPlayer: 'lightcast' })?.src).toBe('https://www.lightcast.com/embed/player.php?id=98765&type=vod')
  })
  it('none, or the chosen source missing its id → null', () => {
    expect(heroPlayerEmbed({ ...base, heroPlayer: 'none' })).toBeNull()
    expect(heroPlayerEmbed({ ...base, youtubePlaylistId: undefined, heroPlayer: 'youtube' })).toBeNull()
  })
})
