import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseEwtnSchedule, splitAiring } from '@/lib/schedule/parseEwtn'

const html = readFileSync('tests/fixtures/ewtn-schedule.html', 'utf8')

describe('parseEwtnSchedule', () => {
  it('reads every entry with UTC start/end, decoded title, host and airing', () => {
    const e = parseEwtnSchedule(html)
    expect(e).toHaveLength(4)
    expect(e[0]).toEqual({ start: '2026-11-09T11:00:00.000Z', end: '2026-11-09T13:00:00.000Z', title: 'The Son Rise Morning Show', host: 'Matt Swaim & Anna Mitchell', airing: 'live' })
    expect(e[1]).toMatchObject({ title: 'Take 2 w/Jerry & Debbie', airing: 'encore' })
    expect(e[2]).toEqual({ start: '2026-11-09T14:00:00.000Z', end: '2026-11-09T15:00:00.000Z', title: "Fr. Spitzer's Universe", host: 'Fr. Robert Spitzer' })
    expect(e[3]).toMatchObject({ title: 'EWTN Live', airing: 'encore' })
    expect(e[3].host).toBeUndefined()
  })
  it('skips entries with bad or reversed times and returns them sorted', () => {
    const bad = html.replace('2026-11-09T15:00:00Z" data-endtime="2026-11-09T15:30:00Z', '2026-11-09T15:30:00Z" data-endtime="2026-11-09T15:00:00Z').replace('2026-11-09T14:00:00Z" data-endtime', 'nope" data-endtime')
    expect(parseEwtnSchedule(bad).map((x) => x.title)).toEqual(['The Son Rise Morning Show', 'Take 2 w/Jerry & Debbie'])
  })
  it('returns [] for unrelated HTML', () => expect(parseEwtnSchedule('<html><body>Maintenance</body></html>')).toEqual([]))
})

describe('splitAiring', () => {
  it.each([
    ['Daily Mass (LIVE)', 'Daily Mass', 'live'],
    ['Called to Communion (Encore)', 'Called to Communion', 'encore'],
    ['The Journey Home (encore)', 'The Journey Home', 'encore'],
    ['Holy Rosary', 'Holy Rosary', undefined],
    ['Live with Passion!', 'Live with Passion!', undefined],
  ])('%s', (raw, title, airing) => expect(splitAiring(raw)).toEqual(airing ? { title, airing } : { title }))
})
