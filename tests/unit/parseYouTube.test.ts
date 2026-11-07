import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseYouTubePlaylistItems } from '@/lib/episodes/parseYouTube'

const json = JSON.parse(readFileSync('tests/fixtures/youtube-playlistItems.json', 'utf8'))

describe('parseYouTubePlaylistItems', () => {
  it('maps public videos and drops private or deleted ones', () => {
    expect(parseYouTubePlaylistItems(json)).toEqual([
      {
        guid: 'yt:abc123DEF45',
        title: 'Fall Pledge Drive | The Knights of Columbus',
        publishedAt: '2026-11-03T15:00:00.000Z',
        videoId: 'abc123DEF45',
        artworkUrl: 'https://i.ytimg.com/vi/abc123DEF45/hqdefault.jpg',
        summary: 'Thank you to the Knights.',
        link: 'https://www.youtube.com/watch?v=abc123DEF45',
      },
    ])
  })
  it('tolerates junk', () => {
    expect(parseYouTubePlaylistItems(null)).toEqual([])
    expect(parseYouTubePlaylistItems({ items: 'x' })).toEqual([])
  })
})
