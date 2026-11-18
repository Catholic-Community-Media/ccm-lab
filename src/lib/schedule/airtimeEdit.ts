import { PRODUCED_BY_OPTIONS, type ProducedBy } from '@/lib/shows/producedBy'
import { parseAirtime, type Airtime } from './airtimes'

export type NewShow = { name: string; producedBy: ProducedBy; network?: number | null }
export type ParsedRequest =
  | { op: 'add'; showId: number; base: string; airtime: Airtime }
  | { op: 'add'; newShow: NewShow; airtime: Airtime }
  | { op: 'update'; showId: number; base: string; rowId: string; airtime: Airtime }
  | { op: 'delete'; showId: number; base: string; rowId: string }

const PRODUCERS = new Set<string>(PRODUCED_BY_OPTIONS.map((o) => o.value))

export function planAirtimeEdit(body: unknown): { ok: true; req: ParsedRequest } | { ok: false; error: string } {
  const b = (body ?? {}) as Record<string, unknown>
  const op = b.op
  if (op !== 'add' && op !== 'update' && op !== 'delete') return { ok: false, error: 'Unknown change.' }
  const parsed = op === 'delete' ? null : parseAirtime(b.airtime)
  if (parsed && !parsed.ok) return parsed
  const airtime = parsed?.ok ? parsed.airtime : undefined
  if (op === 'add' && b.newShow) {
    const n = b.newShow as Record<string, unknown>
    const name = String(n.name ?? '').trim()
    if (!name) return { ok: false, error: 'Give the new show a name.' }
    if (!PRODUCERS.has(String(n.producedBy))) return { ok: false, error: 'Pick who produces the show.' }
    const network = typeof n.network === 'number' ? n.network : null
    if (n.producedBy === 'other' && network == null) return { ok: false, error: 'Pick the provider.' }
    return { ok: true, req: { op, newShow: { name, producedBy: n.producedBy as ProducedBy, network }, airtime: airtime! } }
  }
  const showId = typeof b.showId === 'number' ? b.showId : NaN
  const base = typeof b.base === 'string' ? b.base : ''
  if (!Number.isInteger(showId)) return { ok: false, error: 'Pick a show.' }
  if (!base) return { ok: false, error: 'This calendar is out of date. Reload and try again.' }
  if (op === 'add') return { ok: true, req: { op, showId, base, airtime: airtime! } }
  const rowId = typeof b.rowId === 'string' ? b.rowId : ''
  if (!rowId) return { ok: false, error: 'Missing airtime.' }
  return op === 'update' ? { ok: true, req: { op, showId, base, rowId, airtime: airtime! } } : { ok: true, req: { op, showId, base, rowId } }
}

export function applyAirtimeEdit(rows: Airtime[], req: ParsedRequest): Airtime[] | null {
  if (req.op === 'add') return [...rows, req.airtime]
  if (!rows.some((r) => r.id === req.rowId)) return null
  if (req.op === 'delete') return rows.filter((r) => r.id !== req.rowId)
  return rows.map((r) => (r.id === req.rowId ? { ...req.airtime, id: r.id } : r))
}
