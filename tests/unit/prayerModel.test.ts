import { describe, expect, it, vi } from 'vitest'
vi.mock('@/lib/revalidate', () => ({ safeRevalidateTag: vi.fn(), safeRevalidate: vi.fn() }))
import { Intentions, stampApproval } from '@/collections/Intentions'
import { PrayerSettings } from '@/globals/PrayerSettings'
import { safeRevalidateTag } from '@/lib/revalidate'

const editor = { req: { user: { id: 3, role: 'editor' } } } as never
const volunteer = { req: { user: { id: 4, role: 'volunteer' } } } as never

describe('intentions collection', () => {
  it('editors read/update/delete; nobody creates through REST', () => {
    const a = Intentions.access!
    expect((a.read as (x: never) => boolean)(editor)).toBe(true)
    expect((a.read as (x: never) => boolean)(volunteer)).toBe(false)
    expect((a.create as (x: never) => boolean)(editor)).toBe(false)
    expect((a.update as (x: never) => boolean)(editor)).toBe(true)
    expect((a.delete as (x: never) => boolean)(editor)).toBe(true)
  })
  it('stamps approval when status becomes approved, clears it otherwise', () => {
    const now = '2026-11-18T12:00:00.000Z'
    expect(stampApproval({ data: { status: 'approved' }, originalDoc: { status: 'new' }, userId: 3, now })).toEqual({ status: 'approved', approvedBy: 3, approvedAt: now })
    expect(stampApproval({ data: { status: 'approved' }, originalDoc: { status: 'approved', approvedBy: 9, approvedAt: 'x' }, userId: 3, now })).toEqual({ status: 'approved' })
    expect(stampApproval({ data: { status: 'hidden' }, originalDoc: { status: 'approved' }, userId: 3, now })).toEqual({ status: 'hidden' })
    expect(stampApproval({ data: { status: 'new' }, originalDoc: { status: 'approved' }, userId: 3, now })).toEqual({ status: 'new', approvedBy: null, approvedAt: null })
  })
  it('revalidates the recent list after changes and deletes', async () => {
    for (const h of [...(Intentions.hooks?.afterChange ?? []), ...(Intentions.hooks?.afterDelete ?? [])]) await (h as (a: never) => unknown)({ doc: {} } as never)
    expect(safeRevalidateTag).toHaveBeenCalledWith('prayer-recent')
  })
})

describe('prayerSettings global', () => {
  it('has the settings fields with the right defaults', () => {
    type F = { name?: string; defaultValue?: unknown; fields?: F[] }
    const flat = (fs: F[]): F[] => fs.flatMap((x) => (x.fields && !x.name ? flat(x.fields) : [x]))
    const f = Object.fromEntries(flat(PrayerSettings.fields as F[]).filter((x) => x.name).map((x) => [x.name, x.defaultValue]))
    expect(f).toMatchObject({ pauseAll: false, dailyOn: true, dailyTime: '05:00' })
    expect(Object.keys(f)).toEqual(expect.arrayContaining(['recipients', 'dailyLastSentAt', 'dailyLastResult']))
  })
})
