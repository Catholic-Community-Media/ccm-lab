import { describe, expect, it } from 'vitest'
import { editEntry, editKey, recordEdit, type EditLogPayload } from '@/lib/editLog/record'

type Row = Record<string, unknown> & { id: number; createdAt: string; updatedAt: string }
type W = Record<string, unknown>

/** In-memory stand-in for the four Payload calls recordEdit makes (only the where shapes it uses). */
function fakePayload() {
  const rows: Row[] = []
  let clock = 0
  let nextId = 1
  const stamp = () => new Date(Date.UTC(2026, 10, 16, 9, 0, clock++)).toISOString()
  const test = (row: Row, w?: W): boolean => {
    if (!w) return true
    if (Array.isArray(w.and)) return (w.and as W[]).every((x) => test(row, x))
    return Object.entries(w).every(([k, c]) => {
      const cond = c as Record<string, unknown>
      const v = row[k] ?? null
      if ('equals' in cond) return v === cond.equals
      if ('exists' in cond) return cond.exists ? v !== null : v === null
      if ('in' in cond) return (cond.in as unknown[]).includes(v)
      throw new Error(`fake payload: unsupported where ${JSON.stringify(cond)}`)
    })
  }
  const sorted = (list: Row[], sort?: string) => {
    if (!sort) return list
    const desc = sort.startsWith('-')
    const k = sort.replace(/^-/, '')
    return [...list].sort((a, b) => (String(a[k]) < String(b[k]) ? -1 : String(a[k]) > String(b[k]) ? 1 : 0) * (desc ? -1 : 1))
  }
  const api = {
    rows,
    async find(a: { where?: W; sort?: string; limit?: number }) {
      return { docs: sorted(rows.filter((r) => test(r, a.where)), a.sort).slice(0, a.limit ?? 10) }
    },
    async create(a: { data: Record<string, unknown> }) {
      const t = stamp()
      const row = { ...a.data, id: nextId++, createdAt: t, updatedAt: t } as Row
      rows.push(row)
      return row
    },
    async update(a: { id: number | string; data: Record<string, unknown> }) {
      const row = rows.find((r) => r.id === a.id)!
      Object.assign(row, a.data, { updatedAt: stamp() })
      return row
    },
    async delete(a: { where: W }) {
      const gone = new Set(rows.filter((r) => test(r, a.where)).map((r) => r.id))
      for (let i = rows.length - 1; i >= 0; i--) if (gone.has(rows[i].id)) rows.splice(i, 1)
      return {}
    },
    async count() {
      return { totalDocs: rows.length }
    },
  }
  return api
}
const asPayload = (f: ReturnType<typeof fakePayload>) => f as unknown as EditLogPayload

describe('editEntry', () => {
  it('maps a save to one log entry', () => {
    expect(editEntry({ kind: 'page', id: 3 }, { publish: false, autosave: false }, 7, 'Our Story')).toEqual({ user: 7, target: 'page', targetId: 3, label: 'Our Story', action: 'draft' })
    expect(editEntry({ kind: 'page', id: 3 }, { publish: false, autosave: true }, 7, 'Our Story')).toMatchObject({ action: 'autosave' })
    expect(editEntry({ kind: 'page', id: 3 }, { publish: true, autosave: false }, 7, 'Our Story')).toMatchObject({ action: 'publish' })
    expect(editEntry({ kind: 'show', id: 5 }, { publish: true, autosave: false }, 7, 'Wake Up!')).toEqual({ user: 7, target: 'show', targetId: 5, label: 'Wake Up!', action: 'publish' })
    expect(editEntry({ kind: 'footerTop' }, { publish: true, autosave: false }, 7, 'ignored')).toEqual({ user: 7, target: 'announcement', targetId: null, label: 'Announcement bar', action: 'publish' })
  })
  it('keys targets the same way everywhere', () => {
    expect(editKey('page', 3)).toBe('page:3')
    expect(editKey('show', 5)).toBe('show:5')
    expect(editKey('announcement', null)).toBe('announcement')
  })
})

describe('recordEdit', () => {
  it('writes one row per draft or publish save, with the user, target and label', async () => {
    const f = fakePayload()
    await recordEdit(asPayload(f), { user: 7, target: 'page', targetId: 3, label: 'Our Story', action: 'draft' })
    await recordEdit(asPayload(f), { user: 7, target: 'page', targetId: 3, label: 'Our Story', action: 'publish' })
    expect(f.rows.map((r) => [r.user, r.target, r.targetId, r.label, r.action])).toEqual([
      [7, 'page', 3, 'Our Story', 'draft'],
      [7, 'page', 3, 'Our Story', 'publish'],
    ])
  })
  it('collapses a run of autosaves by the same user on the same target into one row whose time moves forward', async () => {
    const f = fakePayload()
    const auto = { user: 7, target: 'page' as const, targetId: 3, label: 'Our Story', action: 'autosave' as const }
    await recordEdit(asPayload(f), auto)
    const first = f.rows[0].updatedAt
    await recordEdit(asPayload(f), { ...auto, label: 'Our Story (renamed)' })
    await recordEdit(asPayload(f), auto)
    expect(f.rows).toHaveLength(1)
    expect(f.rows[0].updatedAt > first).toBe(true)
    // Someone else's autosave, another page, or an autosave after a draft save each start a new row.
    await recordEdit(asPayload(f), { ...auto, user: 8 })
    await recordEdit(asPayload(f), { ...auto, targetId: 4 })
    await recordEdit(asPayload(f), { ...auto, action: 'draft' })
    await recordEdit(asPayload(f), auto)
    expect(f.rows.map((r) => `${r.user}/${r.targetId}/${r.action}`)).toEqual(['7/3/autosave', '8/3/autosave', '7/4/autosave', '7/3/draft', '7/3/autosave'])
  })
  it('collapses on a target without an id (null targetId)', async () => {
    const f = fakePayload()
    const e = { user: 7, target: 'announcement' as const, targetId: null, label: 'Announcement bar', action: 'autosave' as const }
    await recordEdit(asPayload(f), e)
    await recordEdit(asPayload(f), e)
    expect(f.rows).toHaveLength(1)
  })
  it('keeps only the newest rows', async () => {
    const f = fakePayload()
    for (let i = 1; i <= 5; i++) await recordEdit(asPayload(f), { user: 7, target: 'page', targetId: i, label: `P${i}`, action: 'draft' }, { keep: 3 })
    expect(f.rows.map((r) => r.label)).toEqual(['P3', 'P4', 'P5'])
  })
})
