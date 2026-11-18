import { describe, expect, it } from 'vitest'
import { eventHref, toPublicEvent } from '@/lib/events/publicEvent'
import { pickUpcoming } from '@/lib/events/upcoming'
import { registerAction, zeffyTicketingEmbed } from '@/lib/events/register'
import { endError, locationError, repeatError, timingError } from '@/lib/events/validate'
import { dayValue } from '@/lib/events/recur'

const doc = {
  id: 3, title: 'Gala', slug: 'gala', kind: 'ccm', status: 'published', start: '2026-12-05T00:00:00.000Z', end: '2026-12-05T03:00:00.000Z', allDay: false,
  repeat: 'none', location: 'L’Auberge', city: 'Baton Rouge', state: 'LA', zip: '70810', summary: 'Our gala', registrationUrl: 'https://example.org/t',
  submitter: { firstName: 'A', email: 'a@b.c', phone: '225' }, submittedFile: 9, source: 'submission', emailStatus: 'sent', needsDate: false,
  image: { id: 1, url: '/api/media/file/g.jpg', alt: 'Gala', width: 800, height: 600 }, updatedAt: 'u',
} as never

describe('toPublicEvent', () => {
  it('keeps only public fields', () => {
    const p = toPublicEvent(doc, '<p>Hi</p>')
    const json = JSON.stringify(p)
    for (const secret of ['submitter', 'submittedFile', 'source', 'emailStatus', 'needsDate', 'a@b.c', '225']) expect(json).not.toContain(secret)
    expect(p).toMatchObject({ id: 3, slug: 'gala', href: '/events/gala', descriptionHtml: '<p>Hi</p>', image: { url: '/api/media/file/g.jpg', alt: 'Gala' }, register: { kind: 'link', url: 'https://example.org/t' } })
  })
  it('more info page wins the link', () => {
    expect(eventHref({ slug: 'gala', moreInfoPage: { id: 4, url: 'gala-2027' } })).toBe('/gala-2027')
    expect(eventHref({ slug: 'gala', moreInfoPage: 4 })).toBe('/events/gala')
  })
})

describe('registerAction', () => {
  it('link needs http(s); community events always use the link', () => {
    expect(registerAction({ ...(doc as object), registrationUrl: 'javascript:alert(1)' } as never)).toBeNull()
    expect(registerAction({ ...(doc as object), kind: 'community', register: 'form', rsvpForm: 5 } as never)).toEqual({ kind: 'link', url: 'https://example.org/t' })
  })
  it('CCM events can use Zeffy or an RSVP form', () => {
    expect(registerAction({ ...(doc as object), register: 'zeffy', zeffyUrl: 'https://www.zeffy.com/en-US/ticketing/gala-2026' } as never))
      .toEqual({ kind: 'zeffy', embed: 'https://www.zeffy.com/embed/ticketing/gala-2026', url: 'https://www.zeffy.com/en-US/ticketing/gala-2026' })
    expect(registerAction({ ...(doc as object), register: 'form', rsvpForm: { id: 5 } } as never)).toEqual({ kind: 'form', formId: 5 })
    expect(zeffyTicketingEmbed('https://evil.com/ticketing/x')).toBeNull()
  })
})

describe('pickUpcoming', () => {
  const ev = (id: number, o: Record<string, unknown> = {}) => ({ ...toPublicEvent({ ...(doc as object), id, slug: `e${id}` } as never, ''), featured: false, featureUntil: null, ...o })
  const occ = (id: number, start: string, end: string) => ({ eventId: id, occurrenceDate: start.slice(0, 10), start, end, allDay: false })
  const now = Date.parse('2026-12-01T12:00:00Z')
  it('featured first, then by date; one entry per event; past ones dropped', () => {
    const items = [
      { event: ev(1), occ: occ(1, '2026-12-02T00:00:00Z', '2026-12-02T01:00:00Z') },
      { event: ev(1), occ: occ(1, '2026-12-09T00:00:00Z', '2026-12-09T01:00:00Z') },
      { event: ev(2, { featured: true }), occ: occ(2, '2026-12-20T00:00:00Z', '2026-12-20T01:00:00Z') },
      { event: ev(3), occ: occ(3, '2026-11-30T00:00:00Z', '2026-11-30T01:00:00Z') },
      { event: ev(4, { featured: true, featureUntil: '2026-11-30T00:00:00Z' }), occ: occ(4, '2026-12-03T00:00:00Z', '2026-12-03T01:00:00Z') },
    ]
    const r = pickUpcoming(items, now, 3)
    expect(r.map((x) => [x.event.id, x.featured])).toEqual([[2, true], [1, false], [4, false]])
    expect(r[1].occ.start).toBe('2026-12-02T00:00:00Z')
  })
})

describe('field validators', () => {
  it('end not before start; repeat needs repeatUntil within two years; annual only for single events', () => {
    const t = { start: '2026-12-05T00:00:00Z', end: '2026-12-04T00:00:00Z' }
    expect(timingError(t)).toBe('The end can’t be before the start.')
    expect(timingError({ ...t, end: t.start, repeat: 'weekly' })).toBe('Choose when the repeating stops.')
    expect(timingError({ ...t, end: t.start, repeat: 'weekly', repeatUntil: dayValue('2029-01-01') })).toBe('A repeating event can run for two years at most.')
    expect(timingError({ ...t, end: t.start, repeat: 'weekly', repeatUntil: dayValue('2026-12-01') })).toBe('The repeating has to stop after the first date.')
    expect(timingError({ ...t, end: t.start, repeat: 'weekly', annual: true, repeatUntil: dayValue('2027-01-01') })).toBe('An annual event can’t also repeat.')
    expect(timingError({ ...t, end: t.start })).toBeNull()
  })
  it('repeat problems belong to Repeat until, not End', () => {
    const t = { start: '2026-12-05T00:00:00Z', end: '2026-12-05T01:00:00Z', repeat: 'weekly' as const }
    expect(endError(t)).toBeNull()
    expect(repeatError(t)).toBe('Choose when the repeating stops.')
    expect(repeatError({ ...t, end: '2026-12-04T00:00:00Z', repeatUntil: '2027-01-01T12:00:00.000Z' })).toBeNull()
  })
  it('location is required to publish', () => {
    expect(locationError({ status: 'published', location: ' ' })).toBe('Add a location before publishing.')
    expect(locationError({ status: 'draft', location: '' })).toBeNull()
  })
})
