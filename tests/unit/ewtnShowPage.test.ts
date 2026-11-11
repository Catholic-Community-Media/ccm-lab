import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { matchDirectory, parseEwtnDirectory, parseEwtnShowPage } from '@/lib/shows/ewtnShowPage'

const show = readFileSync('tests/fixtures/ewtn-show-called-to-communion.html', 'utf8')
const dir = readFileSync('tests/fixtures/ewtn-shows-directory.html', 'utf8')

describe('parseEwtnShowPage', () => {
  const r = parseEwtnShowPage(show)
  it('reads art, call-in and blurb without the leading name or call-in', () => {
    expect(r.imageUrl).toBe('https://www.ewtn.com/img/radio/shows/called-to-communion-~BT.jpg')
    expect(r.callIn).toBe('833-288-EWTN (3986)')
    expect(r.description).toMatch(/^Are you "Called to Communion\?" In this LIVE call-in show, Dr\. David Anders/)
    expect(r.description).not.toMatch(/&quot;|&#39;|<strong>/)
  })
  it('reads the latest episodes (max 3, newest first) with title and date', () => {
    expect(r.recent).toHaveLength(3)
    expect(r.recent[0]).toEqual({ title: expect.any(String), date: '2026-11-10' })
    expect(r.recent.map((e) => e.date)).toEqual([...r.recent.map((e) => e.date)].sort().reverse())
  })
  it('empty page -> empty info, no throw', () => expect(parseEwtnShowPage('<html></html>')).toEqual({ recent: [] }))
})

describe('parseEwtnDirectory / matchDirectory', () => {
  const d = parseEwtnDirectory(dir)
  it('lists slug + name for each show once', () => {
    expect(d.length).toBe(20)
    expect(d).toContainEqual({ slug: 'called-to-communion', name: 'Called to Communion' })
  })
  it('matches schedule titles loosely (leading The/EWTN, trailing Radio, w/ = with)', () => {
    expect(matchDirectory('Called to Communion', d)).toBe('called-to-communion')
    expect(matchDirectory('The Son Rise Morning Show', d)).toBe('son-rise-morning-show')
    expect(matchDirectory('EWTN Open Line Monday', d)).toBe('open-line-monday')
    expect(matchDirectory('Women of Grace', d)).toBe('women-of-grace-radio')
    expect(matchDirectory('Holy Rosary', d)).toBeUndefined()
  })
})
