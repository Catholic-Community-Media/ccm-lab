import type { Payload } from 'payload'
import { EWTN_UA } from '@/lib/schedule/importPlan'
import type { EwtnEntry, ShowRef } from '@/lib/schedule/types'
import { EWTN_SHOWS_URL, ewtnShowUrl, parseEwtnDirectory, parseEwtnShowPage } from './ewtnShowPage'
import { isEwtnShow } from './network'
import { planStubs } from './stubs'
import { planOffAir, type OffAirShow } from './offAir'

const REFRESH_MS = 20 * 3600_000
const get = async (url: string, fetchImpl: typeof fetch) => {
  const res = await fetchImpl(url, { headers: { 'user-agent': EWTN_UA }, signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`${url} HTTP ${res.status}`)
  return res.text()
}

const showRefs = (docs: any[]): ShowRef[] =>
  docs.map((s) => ({ slug: s.slug, name: s.name, visible: !!s.visible, aliases: (s.aliases ?? []).map((a: any) => a.alias).filter(Boolean) }))

export async function ensureShowStubs(payload: Payload, entries: EwtnEntry[], fetchImpl: typeof fetch = fetch): Promise<number> {
  const { docs } = await payload.find({ collection: 'shows', limit: 1000, depth: 0, pagination: false })
  const shows = showRefs(docs)
  const taken = new Set(docs.map((d: any) => d.slug as string))
  if (planStubs(entries, shows, taken, []).length === 0) return 0
  let dir: ReturnType<typeof parseEwtnDirectory> = []
  try { dir = parseEwtnDirectory(await get(EWTN_SHOWS_URL, fetchImpl)) } catch (err) { payload.logger.warn({ err }, 'EWTN show directory unavailable; stubs created without EWTN slugs') }
  const plans = planStubs(entries, shows, taken, dir)
  let created = 0
  for (const p of plans) {
    try {
      const { aliases, ...rest } = p
      await payload.create({ collection: 'shows', data: { ...rest, ...(aliases ? { aliases: aliases.map((alias) => ({ alias })) } : {}), visible: false, producedBy: 'ewtn', onDemandSource: 'none' } as never })
      created++
    } catch (err) {
      payload.logger.warn({ err, show: p.name }, 'show stub create failed; continuing')
    }
  }
  payload.logger.info({ created }, 'show stubs created')
  return created
}

export async function refreshEwtnRecent(payload: Payload, opts: { fetchImpl?: typeof fetch; now?: number } = {}): Promise<number> {
  const fetchImpl = opts.fetchImpl ?? fetch
  const now = opts.now ?? Date.now()
  const { docs } = await payload.find({ collection: 'shows', where: { and: [{ visible: { equals: true } }, { ewtnSlug: { exists: true } }] }, limit: 200, depth: 1, pagination: false })
  const due = docs.filter((s: any) => s.visible && s.ewtnSlug && isEwtnShow(s) && (!s.ewtnFetchedAt || now - Date.parse(s.ewtnFetchedAt) >= REFRESH_MS))
  let n = 0
  for (const s of due as any[]) {
    try {
      const info = parseEwtnShowPage(await get(ewtnShowUrl(s.ewtnSlug), fetchImpl))
      await payload.update({ collection: 'shows', id: s.id, data: { ewtnRecent: info.recent, ewtnFetchedAt: new Date(now).toISOString() } as never })
      n++
    } catch (err) {
      payload.logger.warn({ err, show: s.slug }, 'EWTN episodes refresh failed')
    }
  }
  return n
}

const MAX_IMAGE = 5 * 1024 * 1024

export class ShowNotFoundError extends Error {}

export async function fillFromEwtn(payload: Payload, id: number | string, fetchImpl: typeof fetch = fetch): Promise<{ filled: string[] }> {
  let show: any
  try {
    show = await payload.findByID({ collection: 'shows', id, depth: 1 })
  } catch (err) {
    if ((err as { status?: number })?.status === 404 || (err as Error)?.name === 'NotFound') throw new ShowNotFoundError('Show not found')
    throw err
  }
  if (!show) throw new ShowNotFoundError('Show not found')
  if (!isEwtnShow(show)) throw new Error('Fill from EWTN is only for EWTN programs')
  if (!show.ewtnSlug) throw new Error('Add the EWTN slug first')
  const info = parseEwtnShowPage(await get(ewtnShowUrl(show.ewtnSlug), fetchImpl))
  const data: Record<string, unknown> = {}
  const filled: string[] = []
  if (!show.description && info.description) { data.description = info.description; filled.push('description') }
  if (!show.callIn && info.callIn) { data.callIn = info.callIn; filled.push('call-in') }
  if (!show.artwork && info.imageUrl?.startsWith('https://www.ewtn.com/')) {
    try {
      const res = await fetchImpl(info.imageUrl, { headers: { 'user-agent': EWTN_UA }, signal: AbortSignal.timeout(20_000), redirect: 'manual' })
      if (!res.ok || Number(res.headers.get('content-length') ?? 0) > MAX_IMAGE) throw new Error('image rejected (status or size)')
      const type = res.headers.get('content-type') ?? ''
      const buf = Buffer.from(await res.arrayBuffer())
      if (res.ok && type.startsWith('image/') && buf.length <= MAX_IMAGE) {
        const name = info.imageUrl.split('/').pop()!.replace(/[^A-Za-z0-9._-]/g, '')
        const media: any = await payload.create({ collection: 'media', data: { alt: `${show.name} show art` } as never, file: { data: buf, mimetype: type, name, size: buf.length } })
        data.artwork = media.id
        filled.push('artwork')
      }
    } catch (err) {
      payload.logger.warn({ err, show: show.slug }, 'EWTN art download failed')
    }
  }
  data.ewtnRecent = info.recent
  data.ewtnFetchedAt = new Date().toISOString()
  filled.push('episodes')
  await payload.update({ collection: 'shows', id, data: data as never })
  return { filled }
}

/** After each import: stamp shows seen on EWTN's schedule, hide ones long gone, restore ones the sync hid that are back. */
export async function syncOffAir(payload: Payload, entries: EwtnEntry[], now = Date.now()): Promise<{ hidden: number; restored: number; heldBack: number }> {
  const { docs } = await payload.find({ collection: 'shows', limit: 1000, depth: 0, pagination: false, overrideAccess: true })
  const shows: OffAirShow[] = (docs as any[]).map((s) => ({
    id: s.id, name: s.name, aliases: (s.aliases ?? []).map((a: any) => a.alias).filter(Boolean), visible: !!s.visible, producedBy: s.producedBy,
    hasAirtimes: (s.airtimes ?? []).length > 0, keepWhenOffAir: !!s.keepWhenOffAir, lastOnEwtnAt: s.lastOnEwtnAt ?? null, offAirSince: s.offAirSince ?? null,
  }))
  const plan = planOffAir(shows, entries, now)
  const iso = new Date(now).toISOString()
  const last = new Map(shows.map((s) => [s.id, s.lastOnEwtnAt]))
  const update = (id: number, data: Record<string, unknown>) =>
    payload.update({ collection: 'shows', id, data: data as never, overrideAccess: true, context: { offAirSync: true } })
      .catch((err) => payload.logger.warn({ err, show: id }, 'off-air update failed; continuing'))
  const restore = new Set(plan.restore)
  for (const id of plan.seen) {
    if (restore.has(id)) await update(id, { visible: true, offAirSince: null, backOnAirAt: iso, lastOnEwtnAt: iso })
    else if (now - Date.parse(last.get(id) ?? '1970-01-01') >= 20 * 3600_000) await update(id, { lastOnEwtnAt: iso })
  }
  for (const id of plan.startClock) await update(id, { lastOnEwtnAt: iso })
  for (const id of plan.hide) await update(id, { visible: false, offAirSince: iso })
  if (plan.heldBack) payload.logger.error({ heldBack: plan.heldBack }, 'off-air: too many shows to hide at once; hid none')
  await payload.updateGlobal({ slug: 'ewtnSchedule', data: { offAirHeldBack: plan.heldBack } as never })
  payload.logger.info({ hidden: plan.hide.length, restored: plan.restore.length, heldBack: plan.heldBack }, 'off-air sync done')
  return { hidden: plan.hide.length, restored: plan.restore.length, heldBack: plan.heldBack }
}
