import type { Payload, PayloadRequest } from 'payload'

export const FIXED_SYSTEM_PAGES: { route: string; menuLabel: string }[] = [
  { route: '/', menuLabel: 'Home' },
  { route: '/listen', menuLabel: 'Listen Live' },
  { route: '/watch', menuLabel: 'Watch' },
  { route: '/schedule', menuLabel: 'Schedule' },
  { route: '/shows', menuLabel: 'Shows' },
  { route: '/terms', menuLabel: 'Terms of Use' },
  { route: '/staff', menuLabel: 'Our Staff' },
  { route: '/events', menuLabel: 'Events' },
  { route: '/calendar', menuLabel: 'Calendar' },
  { route: '/events/submit', menuLabel: 'Submit an Event' },
  { route: '/news', menuLabel: 'News' },
  { route: '/reflections', menuLabel: 'Gospel Reflections' },
  { route: '/today', menuLabel: 'Today in the Church' },
]

type Id = number | string
export type ExistingSystemPage = { id: Id; route: string; source?: string | null; show?: Id | null }
export type ShowLite = { id: Id; slug: string; name: string; visible?: boolean | null }
export type SystemPageCreate = { route: string; menuLabel: string; state: 'hidden'; source: 'fixed' | 'show'; show?: Id }
export type SystemPagePlan = { create: SystemPageCreate[]; update: { id: Id; route: string }[]; remove: Id[] }

export function planSystemPages(existing: ExistingSystemPage[], shows: ShowLite[]): SystemPagePlan {
  const plan: SystemPagePlan = { create: [], update: [], remove: [] }
  const showById = new Map(shows.map((s) => [String(s.id), s]))
  const rowsByShow = new Map<string, ExistingSystemPage>()
  for (const e of existing) {
    if (e.source !== 'show') continue
    const show = e.show != null ? showById.get(String(e.show)) : undefined
    if (!show || !show.visible) { plan.remove.push(e.id); continue }
    rowsByShow.set(String(show.id), e)
    const route = `/shows/${show.slug}`
    if (e.route !== route) plan.update.push({ id: e.id, route })
  }
  // Routes of rows being removed are free for new rows in this same plan.
  const removed = new Set(plan.remove.map(String))
  const routes = new Set(existing.filter((e) => !removed.has(String(e.id))).map((e) => e.route))
  for (const f of FIXED_SYSTEM_PAGES) {
    if (!routes.has(f.route)) plan.create.push({ route: f.route, menuLabel: f.menuLabel, state: 'hidden', source: 'fixed' })
  }
  for (const s of shows) {
    if (!s.visible || rowsByShow.has(String(s.id))) continue
    const route = `/shows/${s.slug}`
    if (routes.has(route)) continue
    plan.create.push({ route, menuLabel: s.name, state: 'hidden', source: 'show', show: s.id })
  }
  return plan
}

type Opts = { req?: Partial<PayloadRequest> }

async function apply(payload: Payload, plan: SystemPagePlan, req?: Partial<PayloadRequest>) {
  const base = { collection: 'systemPages' as const, overrideAccess: true, ...(req ? { req } : {}) }
  for (const id of plan.remove) await payload.delete({ ...base, id })
  for (const u of plan.update) await payload.update({ ...base, id: u.id, data: { route: u.route } })
  for (const data of plan.create) await payload.create({ ...base, data: data as never })
  return { created: plan.create.length, removed: plan.remove.length }
}

const idOf = (v: unknown): Id | null => (v && typeof v === 'object' ? ((v as { id?: Id }).id ?? null) : ((v as Id | null) ?? null))

export async function syncSystemPages(payload: Payload, opts: Opts = {}): Promise<{ created: number; removed: number }> {
  const { req } = opts
  const ctx = { overrideAccess: true, depth: 0, limit: 0, pagination: false as const, ...(req ? { req } : {}) }
  const pages = await payload.find({ collection: 'systemPages', ...ctx })
  const shows = await payload.find({ collection: 'shows', ...ctx })
  const existing = pages.docs.map((p) => ({ id: p.id, route: p.route, source: p.source, show: idOf(p.show) }))
  const lite = shows.docs.map((s) => ({ id: s.id, slug: s.slug, name: s.name, visible: s.visible }))
  return apply(payload, planSystemPages(existing, lite), req)
}

/** Runs the same plan for one show (afterChange/afterDelete); a missing show removes its row. */
export async function syncShowPage(payload: Payload, showId: Id, opts: Opts = {}): Promise<{ created: number; removed: number }> {
  const { req } = opts
  const ctx = { overrideAccess: true, depth: 0, limit: 0, pagination: false as const, ...(req ? { req } : {}) }
  const rows = await payload.find({ collection: 'systemPages', where: { show: { equals: showId } }, ...ctx })
  const show = await payload.find({ collection: 'shows', where: { id: { equals: showId } }, ...ctx })
  const existing = rows.docs.map((p) => ({ id: p.id, route: p.route, source: p.source, show: idOf(p.show) }))
  const lite = show.docs.map((s) => ({ id: s.id, slug: s.slug, name: s.name, visible: s.visible }))
  const plan = planSystemPages(existing, lite)
  plan.create = plan.create.filter((c) => c.source === 'show') // fixed routes are the full sync's job
  return apply(payload, plan, req)
}
