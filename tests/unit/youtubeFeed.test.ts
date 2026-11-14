import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parsePlaylistFeed } from '@/lib/blocks/youtubeFeed'

describe('parsePlaylistFeed', () => {
  it('reads videos newest first with id, title, date and thumbnail', () => {
    const v = parsePlaylistFeed(readFileSync('tests/fixtures/youtube-playlist-feed.xml', 'utf8'))
    expect(v.length).toBeGreaterThan(0)
    expect(v[0]).toMatchObject({ videoId: expect.stringMatching(/^[A-Za-z0-9_-]{11}$/), title: expect.any(String), thumbnail: expect.stringMatching(/^https:\/\/i\d?\.ytimg\.com\//) })
    const dates = v.map((x) => Date.parse(x.publishedAt))
    expect([...dates].sort((a, b) => b - a)).toEqual(dates)
  })
  it('returns [] for anything that is not a feed', () => {
    expect(parsePlaylistFeed('<html></html>')).toEqual([])
    expect(parsePlaylistFeed('')).toEqual([])
  })
  it('decodes entities, sorts by date and drops entries without an id or date', () => {
    const e = (id: string, title: string, date: string) => `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title>${date ? `<published>${date}</published>` : ''}<media:thumbnail url="https://i1.ytimg.com/vi/${id}/hqdefault.jpg"/></entry>`
    const v = parsePlaylistFeed(`<feed>${e('aaaaaaaaaaa', 'A &amp; B &quot;q&quot; &#39;s&#39;', '2026-01-01T00:00:00+00:00')}${e('bbbbbbbbbbb', 'New', '2026-02-01T00:00:00+00:00')}${e('ccccccccccc', 'No date', '')}</feed>`)
    expect(v.map((x) => x.videoId)).toEqual(['bbbbbbbbbbb', 'aaaaaaaaaaa'])
    expect(v[1].title).toBe('A & B "q" \'s\'')
  })
})
