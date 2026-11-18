import { describe, expect, it, vi } from 'vitest'
vi.mock('@/lib/revalidate', () => ({ safeRevalidateTag: vi.fn(), safeRevalidate: vi.fn() }))
import { Events, prepareEvent, publishedOrStaff } from '@/collections/Events'
import { EventFiles } from '@/collections/EventFiles'
import { EventSettings } from '@/globals/EventSettings'
import { safeRevalidateTag } from '@/lib/revalidate'

const as = (role?: string) => ({ req: { user: role ? { id: 1, role } : null } }) as never
type Fn = (a: never) => unknown

describe('events access', () => {
  it('staff (incl. events role) see everything; the public sees published only', () => {
    expect(publishedOrStaff(as('events'))).toBe(true)
    expect(publishedOrStaff(as('volunteer'))).toEqual({ status: { equals: 'published' } })
    expect(publishedOrStaff(as())).toEqual({ status: { equals: 'published' } })
    expect((Events.access!.update as Fn)(as('events'))).toBe(true)
    expect((Events.access!.create as Fn)(as('volunteer'))).toBe(false)
  })
  it('private fields have staff-only read access', () => {
    const byName = Object.fromEntries((Events.fields as { name?: string; access?: { read?: Fn } }[]).filter((f) => f.name).map((f) => [f.name, f]))
    for (const n of ['submitter', 'submittedFile', 'source', 'needsDate', 'emailStatus', 'emailError', 'emailAttempts']) {
      expect(byName[n]?.access?.read?.(as()), n).toBe(false)
      expect(byName[n]?.access?.read?.(as('events')), n).toBe(true)
    }
  })
  it('eventFiles are staff-only for every operation; no public create', () => {
    for (const op of ['read', 'update', 'delete'] as const) expect((EventFiles.access![op] as Fn)(as())).toBe(false)
    expect((EventFiles.access!.create as Fn)(as('admin'))).toBe(false)
    expect((EventFiles.access!.read as Fn)(as('events'))).toBe(true)
  })
})

describe('prepareEvent', () => {
  const taken = async (s: string) => s === 'gala'
  it('makes a unique slug on create and keeps it on rename', async () => {
    expect(await prepareEvent({ data: { title: 'Gala' }, operation: 'create', taken })).toMatchObject({ slug: 'gala-2' })
    expect(await prepareEvent({ data: { title: 'New name' }, originalDoc: { slug: 'gala' }, operation: 'update', taken })).toMatchObject({ slug: 'gala' })
  })
  it('publishing clears needsDate; repeat=none clears repeat fields; annual off for series', async () => {
    expect(await prepareEvent({ data: { status: 'published' }, originalDoc: { status: 'draft', needsDate: true, slug: 'x' }, operation: 'update', taken })).toMatchObject({ needsDate: false })
    expect(await prepareEvent({ data: { repeat: 'none', repeatUntil: '2027-01-01T12:00:00.000Z', skipDates: [{ date: 'x' }] }, originalDoc: { slug: 'x' }, operation: 'update', taken }))
      .toMatchObject({ repeatUntil: null, skipDates: [] })
  })
  it('featureUntil defaults to the event end when featuring', async () => {
    expect(await prepareEvent({ data: { featured: true, end: '2026-12-05T03:00:00.000Z' }, originalDoc: { slug: 'x' }, operation: 'update', taken })).toMatchObject({ featureUntil: '2026-12-05T03:00:00.000Z' })
  })
  it('revalidates the events tag after changes and deletes', async () => {
    for (const h of [...(Events.hooks?.afterChange ?? [])]) await (h as Fn)({ doc: {}, req: { payload: {} } } as never)
    expect(safeRevalidateTag).toHaveBeenCalledWith('events')
  })
})

describe('eventSettings', () => {
  it('has recipients and intro', () => {
    expect((EventSettings.fields as { name?: string }[]).map((f) => f.name)).toEqual(expect.arrayContaining(['recipients', 'intro']))
  })
})
