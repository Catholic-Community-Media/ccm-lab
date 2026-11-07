import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseDuration, parsePodcastRss } from '@/lib/episodes/parsePodcast'

const xml = readFileSync('tests/fixtures/podbean-sample.xml', 'utf8')

describe('parseDuration', () => {
  it.each([
    ['2648', 2648],
    [2648, 2648],
    ['44:08', 2648],
    ['1:02:03', 3723],
    ['', undefined],
    ['abc', undefined],
    [undefined, undefined],
  ])('%s → %s', (raw, want) => expect(parseDuration(raw)).toBe(want))
})

describe('parsePodcastRss', () => {
  const feed = parsePodcastRss(xml)
  it('reads the channel title and artwork', () => {
    expect(feed.title).toBe('Wake Up!')
    expect(feed.artworkUrl).toMatch(/2021-WakeUp-Avatar/)
  })
  it('keeps only items with an https audio enclosure', () => {
    expect(feed.episodes).toHaveLength(1)
  })
  it('maps an item', () => {
    expect(feed.episodes[0]).toEqual({
      guid: 'catholiccommunityradio.podbean.com/8e723fad-05a0-3633-b0be-74ca21026cc7',
      title: 'Wake Up! 11/6/2026: A Cloth Upon a Table | The Gardener | Advent',
      publishedAt: '2026-11-06T14:04:00.000Z',
      audioUrl: 'https://mcdn.podbean.com/mf/web/nmt9ixprh6ihspbf/WU_11062026-Friday.mp3',
      durationSec: 2648,
      artworkUrl: 'https://pbcdn1.podbean.com/imglogo/image-logo/11657555/2021-WakeUp-Avatar-3000x3000.jpg',
      summary: "We're joined by Marcie Stokman & Allan Smith.",
      link: 'https://catholiccommunityradio.podbean.com/e/wake-up-1162026/',
    })
  })
  it('returns no episodes for garbage input instead of throwing', () => {
    expect(parsePodcastRss('<html>nope</html>').episodes).toEqual([])
  })
})
