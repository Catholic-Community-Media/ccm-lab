import { describe, expect, it } from 'vitest'
import { cleanName, displayName, lastInitial } from '@/lib/prayer/displayName'
import { hasLink } from '@/lib/prayer/links'
import { validateIntention } from '@/lib/prayer/validate'
import { recipientsFor } from '@/lib/prayer/recipients'
import { DAILY_TIME_OPTIONS, dailyWindow } from '@/lib/prayer/daily'
import { resolveRange } from '@/lib/prayer/range'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'
import { LINK_MESSAGE } from '@/lib/prayer/types'

describe('displayName', () => {
  const n = (firstName: string | null, lastName: string | null, display: string) => displayName({ firstName, lastName, display })
  it('builds each choice', () => {
    expect(n('Sarah', 'Robichaux', 'firstLast')).toBe('Sarah R.')
    expect(n('Sarah', 'Robichaux', 'first')).toBe('Sarah')
    expect(n('Sarah', 'Robichaux', 'initials')).toBe('S. R.')
    expect(n('Sarah', 'Robichaux', 'anonymous')).toBe('Anonymous')
  })
  it('never shows more than the last initial', () => {
    expect(n('Ana', 'de la Cruz', 'firstLast')).toBe('Ana D.')
    expect(n('Émile', 'ébert', 'initials')).toBe('É. É.')
    expect(n('Jo', "  o'brien ", 'firstLast')).toBe('Jo O.')
  })
  it('handles missing names', () => {
    expect(n('', 'Robichaux', 'firstLast')).toBe('Anonymous')
    expect(n(null, null, 'initials')).toBe('Anonymous')
    expect(n('Sarah', '', 'firstLast')).toBe('Sarah')
    expect(n('Sarah', null, 'initials')).toBe('S.')
  })
  it('unknown choice falls back to first name + last initial', () => {
    expect(n('Sarah', 'Robichaux', 'bogus')).toBe('Sarah R.')
  })
  it('cleans whitespace and initials skip punctuation', () => {
    expect(cleanName('  Mary   Ann \n')).toBe('Mary Ann')
    expect(cleanName(42)).toBe('')
    expect(lastInitial("'Smith")).toBe('S')
    expect(lastInitial('')).toBe('')
  })
})

describe('hasLink', () => {
  it.each(['see http://x.co', 'https://spam.ru/a', 'www.example.com', 'visit example.com', 'go to cheap-pills.xyz now', 'site.io', 'foo.ab/path'])('flags %s', (s) => expect(hasLink(s)).toBe(true))
  it.each(['Please pray for St. Mary parish', 'Fr. John and Sr. Ann', 'e.g. my family', 'at 10.30 a.m.', 'Mt. Carmel', 'thank you.Amen', 'Jn 3.16', 'my family.Us too', 'pray for me.Co-workers too'])('allows %s', (s) => expect(hasLink(s)).toBe(false))
})

describe('validateIntention', () => {
  const ok = { firstName: ' Sarah ', lastName: 'Robichaux', display: 'firstLast', intention: ' For my mother ' }
  it('cleans valid input', () => {
    expect(validateIntention(ok)).toEqual({ ok: true, data: { firstName: 'Sarah', lastName: 'Robichaux', display: 'firstLast', intention: 'For my mother' } })
  })
  it('requires the intention and caps lengths', () => {
    const r = validateIntention({ ...ok, intention: '  ', firstName: 'x'.repeat(61) })
    expect(r).toEqual({ ok: false, errors: { intention: 'Please write your prayer request.', firstName: 'Please use 60 characters or fewer.' } })
    expect(validateIntention({ ...ok, intention: 'a'.repeat(2001) })).toEqual({ ok: false, errors: { intention: 'Please use 2,000 characters or fewer.' } })
  })
  it('rejects links in any field with the link message', () => {
    expect(validateIntention({ ...ok, lastName: 'www.x.com' })).toEqual({ ok: false, errors: { lastName: LINK_MESSAGE } })
    expect(validateIntention({ ...ok, intention: 'see example.com' })).toEqual({ ok: false, errors: { intention: LINK_MESSAGE } })
  })
  it('defaults an unknown display choice; forces anonymous with no first name', () => {
    expect(validateIntention({ ...ok, display: 'zzz' })).toMatchObject({ ok: true, data: { display: 'firstLast' } })
    expect(validateIntention({ ...ok, firstName: '' })).toMatchObject({ ok: true, data: { display: 'anonymous' } })
  })
  it('keepPrivate with Anonymous drops both names before saving; ignored otherwise', () => {
    expect(validateIntention({ ...ok, display: 'anonymous', keepPrivate: true })).toEqual({ ok: true, data: { firstName: '', lastName: '', display: 'anonymous', intention: 'For my mother' } })
    expect(validateIntention({ ...ok, display: 'anonymous', keepPrivate: false })).toMatchObject({ ok: true, data: { firstName: 'Sarah', lastName: 'Robichaux' } })
    expect(validateIntention({ ...ok, display: 'anonymous', keepPrivate: 'true' })).toMatchObject({ ok: true, data: { firstName: 'Sarah' } })
    expect(validateIntention({ ...ok, display: 'firstLast', keepPrivate: true })).toMatchObject({ ok: true, data: { firstName: 'Sarah', lastName: 'Robichaux', display: 'firstLast' } })
  })
  it('rejects non-objects', () => {
    expect(validateIntention(null)).toEqual({ ok: false, errors: { _form: 'Something went wrong. Please try again.' } })
  })
})

describe('recipientsFor', () => {
  const s = { recipients: [
    { name: 'A', email: 'a@x.org', eachNew: true, daily: true },
    { name: 'B', email: 'B@x.org', eachNew: true, daily: false, paused: true },
    { name: 'C', email: 'c@x.org', eachNew: false, daily: true },
    { name: 'A again', email: 'A@X.org', eachNew: true, daily: true },
  ] }
  it('filters by kind, skips paused, dedupes by email', () => {
    expect(recipientsFor(s, 'eachNew').map((r) => r.email)).toEqual(['a@x.org'])
    expect(recipientsFor(s, 'daily').map((r) => r.email)).toEqual(['a@x.org', 'c@x.org'])
  })
  it('pause all → nobody', () => {
    expect(recipientsFor({ ...s, pauseAll: true }, 'daily')).toEqual([])
    expect(recipientsFor(null, 'daily')).toEqual([])
  })
})

describe('daily', () => {
  const at = (ymd: string, hhmm: string) => chicagoWallToUtc(ymd, Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)))
  it('offers 30-minute steps', () => {
    expect(DAILY_TIME_OPTIONS).toHaveLength(48)
    expect(DAILY_TIME_OPTIONS[10]).toEqual({ label: '5:00 AM', value: '05:00' })
  })
  it('not due before the time, due after, window from the last send', () => {
    const s = { dailyOn: true, dailyTime: '05:00', dailyLastSentAt: new Date(at('2026-11-17', '05:00')).toISOString() }
    expect(dailyWindow(s, at('2026-11-18', '04:59'))).toBeNull()
    expect(dailyWindow(s, at('2026-11-18', '05:10'))).toEqual({ from: at('2026-11-17', '05:00'), to: at('2026-11-18', '05:00') })
  })
  it('already sent today → null; off or paused → null', () => {
    const s = { dailyOn: true, dailyTime: '05:00', dailyLastSentAt: new Date(at('2026-11-18', '05:00')).toISOString() }
    expect(dailyWindow(s, at('2026-11-18', '09:00'))).toBeNull()
    expect(dailyWindow({ ...s, dailyLastSentAt: null, dailyOn: false }, at('2026-11-18', '09:00'))).toBeNull()
    expect(dailyWindow({ ...s, dailyLastSentAt: null, pauseAll: true }, at('2026-11-18', '09:00'))).toBeNull()
  })
  it('first run covers the previous 24 h; default time is 05:00', () => {
    expect(dailyWindow({ dailyOn: true }, at('2026-11-18', '05:30'))).toEqual({ from: at('2026-11-17', '05:00'), to: at('2026-11-18', '05:00') })
  })
  it('a time moved later today sends only what came in since this morning’s list', () => {
    const s = { dailyOn: true, dailyTime: '07:00', dailyLastSentAt: new Date(at('2026-11-18', '05:00')).toISOString() }
    expect(dailyWindow(s, at('2026-11-18', '07:30'))).toEqual({ from: at('2026-11-18', '05:00'), to: at('2026-11-18', '07:00') })
  })
})

describe('resolveRange', () => {
  const now = chicagoWallToUtc('2026-11-18', 9 * 60)
  const s = { dailyLastSentAt: new Date(chicagoWallToUtc('2026-11-18', 5 * 60)).toISOString() }
  it('defaults to since the last daily list', () => {
    expect(resolveRange({}, s, now)).toMatchObject({ range: 'since', from: chicagoWallToUtc('2026-11-18', 300), to: now })
  })
  it('since with no daily list yet → last 24 h', () => {
    expect(resolveRange({}, {}, now)).toMatchObject({ from: now - 86_400_000 })
  })
  it('today, 7, 30 days, custom', () => {
    expect(resolveRange({ range: 'today' }, s, now)).toMatchObject({ from: chicagoWallToUtc('2026-11-18', 0), to: now })
    expect(resolveRange({ range: '7d' }, s, now)).toMatchObject({ from: now - 7 * 86_400_000 })
    expect(resolveRange({ range: '30d' }, s, now)).toMatchObject({ from: now - 30 * 86_400_000 })
    expect(resolveRange({ range: 'custom', from: '2026-11-01', to: '2026-11-02' }, s, now)).toMatchObject({ from: chicagoWallToUtc('2026-11-01', 0), to: chicagoWallToUtc('2026-11-03', 0) })
  })
  it('bad custom dates fall back to since', () => {
    expect(resolveRange({ range: 'custom', from: 'x' }, s, now).range).toBe('since')
    expect(resolveRange({ range: 'custom', from: '2026-13-45' }, s, now).range).toBe('since')
    expect(resolveRange({ range: 'custom', from: '2026-02-30' }, s, now).range).toBe('since')
  })
})
