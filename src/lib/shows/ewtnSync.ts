import type { Payload } from 'payload'
import { EWTN_UA } from '@/lib/schedule/importPlan'
import type { EwtnEntry, ShowRef } from '@/lib/schedule/types'
import { EWTN_SHOWS_URL, ewtnShowUrl, parseEwtnDirectory, parseEwtnShowPage } from './ewtnShowPage'
import { planStubs } from './stubs'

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
  for (const p of plans) {
    await payload.create({ collection: 'shows', data: { ...p, visible: false, kind: 'national', onDemandSource: 'none' } as never })
  }
  payload.logger.info({ created: plans.length }, 'show stubs created')
  return plans.length
}

export async function refreshEwtnRecent(payload: Payload, opts: { fetchImpl?: typeof fetch; now?: number } = {}): Promise<number> {
  const fetchImpl = opts.fetchImpl ?? fetch
  const now = opts.now ?? Date.now()
  const { docs } = await payload.find({ collection: 'shows', where: { and: [{ visible: { equals: true } }, { ewtnSlug: { exists: true } }] }, limit: 200, depth: 0, pagination: false })
  const due = docs.filter((s: any) => s.visible && s.ewtnSlug && (!s.ewtnFetchedAt || now - Date.parse(s.ewtnFetchedAt) >= REFRESH_MS))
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
