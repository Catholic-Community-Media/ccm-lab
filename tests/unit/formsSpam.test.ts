// tests/unit/formsSpam.test.ts
import { describe, expect, it } from 'vitest'
import { countLinks, spamVerdict } from '@/lib/forms/spam'

const NOW = 1_800_000_000_000
const rows = [{ field: 'message', value: 'Hello there' }]
describe('spamVerdict', () => {
  it('passes a normal submission', () => expect(spamVerdict({ hp: '', t: NOW - 10_000, now: NOW, rows })).toBe('ok'))
  it('drops a filled honeypot', () => expect(spamVerdict({ hp: 'http://x', t: NOW - 10_000, now: NOW, rows })).toBe('drop'))
  it('drops a submission under 3 seconds, a missing or future time, or one over 24 hours old', () => {
    for (const t of [NOW - 2_999, undefined, 'abc', NOW + 1000, NOW - 24 * 3_600_000 - 1]) expect(spamVerdict({ hp: '', t, now: NOW, rows })).toBe('drop')
  })
  it('drops more than 3 links across all answers', () => {
    const four = [{ field: 'a', value: 'see https://a.com and www.b.com' }, { field: 'b', value: 'http://c.org http://d.org' }]
    expect(spamVerdict({ hp: '', t: NOW - 10_000, now: NOW, rows: four })).toBe('drop')
    expect(spamVerdict({ hp: '', t: NOW - 10_000, now: NOW, rows: four.slice(0, 1) })).toBe('ok')
  })
  it('counts http(s) and www links', () => expect(countLinks('https://a.com, www.b.com and plain text')).toBe(2))
})
