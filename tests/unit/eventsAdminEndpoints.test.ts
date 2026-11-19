import { describe, expect, it, vi } from 'vitest'
import { eventDeleteEndpoint, eventMoveEndpoint, eventQuickEndpoint, eventUseImageEndpoint } from '@/endpoints/eventCalendar'
import { STALE_MESSAGE } from '@/lib/site/staleSave'
import { dayValue } from '@/lib/events/recur'

const series = { id: 7, title: 'Rosary', kind: 'community', status: 'published', allDay: false, start: '2026-12-05T01:00:00.000Z', end: '2026-12-05T02:00:00.000Z',
  repeat: 'weekly', repeatUntil: dayValue('2027-01-29'), skipDates: [], updatedAt: 'u1' }
function call(ep: { handler: unknown }, body: unknown, role: string | null = 'events', doc: Record<string, unknown> = series) {
  const payload = {
    findByID: vi.fn(async () => doc), update: vi.fn(async () => ({})), create: vi.fn(async () => ({ id: 99 })), delete: vi.fn(async () => ({})),
    logger: { error: vi.fn() },
  }
  const req = { user: role ? { id: 1, role } : null, payload, json: async () => body, data: body }
  return { res: (ep.handler as (r: never) => Promise<Response>)(req as never), payload }
}

describe('admin event endpoints', () => {
  it('need an events-staff login', async () => {
    expect((await call(eventQuickEndpoint, {}, null).res).status).toBe(401)
    expect((await call(eventQuickEndpoint, {}, 'volunteer').res).status).toBe(403)
  })
  it('quick create makes a staff draft', async () => {
    const t = call(eventQuickEndpoint, { title: 'Holy Hour', kind: 'ccm', start: '2026-12-05T01:00:00.000Z', end: '2026-12-05T02:00:00.000Z', allDay: false })
    expect(await (await t.res).json()).toEqual({ id: 99 })
    expect(t.payload.create).toHaveBeenCalledWith(expect.objectContaining({ collection: 'events', data: expect.objectContaining({ status: 'draft', source: 'staff', kind: 'ccm', title: 'Holy Hour', repeat: 'none' }) }))
  })
  it('move: stale base → 409; this-event split applies update + create', async () => {
    const stale = call(eventMoveEndpoint, { id: 7, base: 'old', occurrenceDate: '2026-12-11', start: '2026-12-13T01:00:00.000Z', end: '2026-12-13T02:00:00.000Z', allDay: false, mode: 'this' })
    expect((await stale.res).status).toBe(409)
    expect(await (await stale.res).json()).toEqual({ error: STALE_MESSAGE })
    const t = call(eventMoveEndpoint, { id: 7, base: 'u1', occurrenceDate: '2026-12-11', start: '2026-12-13T01:00:00.000Z', end: '2026-12-13T02:00:00.000Z', allDay: false, mode: 'this' })
    expect((await t.res).status).toBe(200)
    expect(t.payload.update).toHaveBeenCalledWith(expect.objectContaining({ collection: 'events', id: 7 }))
    expect(t.payload.create).toHaveBeenCalledWith(expect.objectContaining({ collection: 'events', data: expect.objectContaining({ detachedFrom: 7, repeat: 'none' }) }))
  })
  it('move rejects unknown modes and bad times', async () => {
    expect((await call(eventMoveEndpoint, { id: 7, base: 'u1', occurrenceDate: '2026-12-11', start: 'nope', end: 'nope', allDay: false, mode: 'this' }).res).status).toBe(400)
    expect((await call(eventMoveEndpoint, { id: 7, base: 'u1', occurrenceDate: '2026-12-11', start: '2026-12-13T01:00:00.000Z', end: '2026-12-13T02:00:00.000Z', allDay: false, mode: 'sideways' }).res).status).toBe(400)
  })
  it('delete all → deletes', async () => {
    const t = call(eventDeleteEndpoint, { id: 7, base: 'u1', occurrenceDate: '2026-12-11', mode: 'all' })
    expect((await t.res).status).toBe(200)
    expect(t.payload.delete).toHaveBeenCalledWith(expect.objectContaining({ collection: 'events', id: 7 }))
  })
  it('use-image needs an image file', async () => {
    const t = call(eventUseImageEndpoint, { id: 7 }, 'editor', { ...series, submittedFile: { id: 3, mimeType: 'application/pdf', filename: 'x.pdf' } })
    expect((await t.res).status).toBe(400)
  })
})

import { buildNeedsAttention } from '@/lib/staff/attention'
import { buildStaffNav } from '@/lib/staff/nav'

describe('Events in the staff admin', () => {
  it('editors and the events role get the events tools in News & events; volunteers do not', () => {
    const ev = (role: string) => buildStaffNav(role).find((x) => x.label === 'News & events')?.links.filter((l) => l.id.startsWith('event')).map((l) => [l.label, l.href])
    for (const role of ['editor', 'events']) expect(ev(role)).toEqual([['Events calendar', '/admin/events'], ['Event submissions settings', '/admin/globals/eventSettings']])
    expect(buildStaffNav('volunteer').some((x) => x.label === 'News & events')).toBe(false)
    expect(ev('contributor')).toEqual([['Events calendar', '/admin/events']])
  })
  it('contributed event drafts get a review row', () => {
    const rows = buildNeedsAttention({ pages: [], oneOffs: [], ewtn: null, today: '2026-11-18', now: Date.parse('2026-11-18T12:00:00Z'),
      events: { submitted: 0, contributed: 2, needsDate: [] } })
    expect(rows.map((r) => [r.key, r.title])).toEqual([['eventcontrib', '2 contributed events ready to review']])
  })
  it('event submissions and annual dates', () => {
    const rows = buildNeedsAttention({ pages: [], oneOffs: [], ewtn: null, today: '2026-11-18', now: Date.parse('2026-11-18T12:00:00Z'),
      events: { submitted: 2, needsDate: [{ id: 4, title: 'Gala' }] } })
    expect(rows).toEqual(expect.arrayContaining([
      { key: 'eventsubmitted', title: '2 events submitted', detail: 'Review the drafts, then publish the ones you want on the calendar.', href: '/admin/collections/events?where[status][equals]=draft&where[source][equals]=submission' },
      { key: 'eventdate:4', title: 'Set next year’s date: Gala', detail: 'It went back to Draft after it ended. Add the new dates, then publish.', href: '/admin/collections/events/4' },
    ]))
  })
})
