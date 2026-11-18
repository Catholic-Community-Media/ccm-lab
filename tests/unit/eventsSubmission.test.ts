import { describe, expect, it } from 'vitest'
import { textToLexical, validateSubmission } from '@/lib/events/submission'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'

const iso = (ymd: string, min: number) => new Date(chicagoWallToUtc(ymd, min)).toISOString()
const ok = {
  firstName: ' Ann ', lastName: 'Lee', email: 'ann@parish.org', title: 'Advent Mission', location: 'St. Mary Church', city: 'New Roads', state: 'LA', zip: '70760',
  phone: '225-555-0100', sponsor: ['parish', 'bogus'], startDate: '2026-12-06', endDate: '2026-12-06', startTime: '18:30', endTime: '20:00',
  summary: 'Three nights', description: 'Line one\nline two\n\nPara two', website: 'https://stmary.org/mission',
}
const today = '2026-11-18'

describe('validateSubmission', () => {
  it('maps a full submission to a draft community event', () => {
    const r = validateSubmission(ok, today)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.data).toMatchObject({
      title: 'Advent Mission', kind: 'community', status: 'draft', source: 'submission', repeat: 'none', allDay: false,
      start: iso('2026-12-06', 1110), end: iso('2026-12-06', 1200), location: 'St. Mary Church', city: 'New Roads', state: 'LA', zip: '70760',
      summary: 'Three nights', registrationUrl: 'https://stmary.org/mission', emailStatus: 'pending', emailAttempts: 0,
      submitter: { firstName: 'Ann', lastName: 'Lee', email: 'ann@parish.org', phone: '225-555-0100', sponsor: ['parish'] },
    })
    expect((r.data.submitter as { submittedAt: string }).submittedAt).toMatch(/^\d{4}-/)
  })
  it('no start time → all day; start time only → one hour', () => {
    const a = validateSubmission({ ...ok, startTime: '', endTime: '', endDate: '2026-12-08' }, today)
    expect(a.ok && a.data).toMatchObject({ allDay: true, start: iso('2026-12-06', 0), end: iso('2026-12-08', 0) })
    const b = validateSubmission({ ...ok, endTime: '' }, today)
    expect(b.ok && b.data).toMatchObject({ allDay: false, end: iso('2026-12-06', 1170) })
  })
  it('required fields, formats and limits', () => {
    const r = validateSubmission({ ...ok, email: 'nope', title: '', phone: '', description: 'x'.repeat(10_001), website: 'ftp://x', zip: '123' }, today)
    expect(r).toEqual({ ok: false, errors: {
      email: 'Please enter a valid email address.', title: 'Please fill this in.', phone: 'Please fill this in.',
      description: 'Please keep this under 10,000 characters.', website: 'Please enter a web address starting with https://', zip: 'Please enter a 5-digit ZIP code.',
    } })
  })
  it('place and city are optional; a street address is kept', () => {
    const r = validateSubmission({ ...ok, location: '', city: '', address: '1901 Division Street' }, today)
    expect(r.ok && r.data).toMatchObject({ location: '', city: '', address: '1901 Division Street' })
  })
  it('dates: not past, not >2 years, end not before start', () => {
    expect(validateSubmission({ ...ok, startDate: '2026-11-17' }, today)).toMatchObject({ ok: false, errors: { startDate: 'Please choose a date that hasn’t passed.' } })
    expect(validateSubmission({ ...ok, startDate: '2029-01-01', endDate: '2029-01-01' }, today)).toMatchObject({ ok: false, errors: { startDate: 'Please choose a date within the next two years.' } })
    expect(validateSubmission({ ...ok, endDate: '2026-12-05' }, today)).toMatchObject({ ok: false, errors: { endDate: 'The end can’t be before the start.' } })
    expect(validateSubmission({ ...ok, endTime: '17:00' }, today)).toMatchObject({ ok: false, errors: { endTime: 'The end can’t be before the start.' } })
  })
})

describe('textToLexical', () => {
  it('paragraphs on blank lines, line breaks inside', () => {
    const j = textToLexical('a\nb\n\nc') as { root: { children: { children: { type: string; text?: string }[] }[] } }
    expect(j.root.children).toHaveLength(2)
    expect(j.root.children[0].children.map((c) => c.type)).toEqual(['text', 'linebreak', 'text'])
    expect(j.root.children[1].children[0].text).toBe('c')
  })
})
