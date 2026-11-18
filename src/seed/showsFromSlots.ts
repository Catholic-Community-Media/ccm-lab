// One-time (spec §6): move Weekly programs onto shows. Dry run unless APPLY=1.
// Run on the lab host: APPLY=1 npx payload run src/seed/showsFromSlots.ts
import { getPayload } from 'payload'
import config from '@payload-config'
import { addDays, chicagoToday, chicagoWallToUtc, ymdOf } from '@/lib/schedule/chicago'
import { findOverlaps, slotsFromShows, type ShowWithAirtimes } from '@/lib/schedule/airtimes'
import { planSlotMoves, type LegacySlot } from '@/lib/schedule/slotMoves'
import { resolveSchedule } from '@/lib/schedule/resolve'
import type { ScheduleInputs } from '@/lib/schedule/types'

const apply = process.env.APPLY === '1'
const payload = await getPayload({ config })
const all = { depth: 0, pagination: false as const, overrideAccess: true }
const showDocs = async () => (await payload.find({ collection: 'shows', ...all })).docs as unknown as (ShowWithAirtimes & { aliases?: { alias: string }[]; visible?: boolean; producedBy?: string })[]
const slotDocs = (await payload.find({ collection: 'scheduleSlots', ...all })).docs as unknown as LegacySlot[]
const before = await showDocs()
const moves = planSlotMoves(slotDocs, before.map((s) => ({ ...s, aliases: (s.aliases ?? []).map((a) => a.alias) })))

// Snapshot the next 14 days for both markets, before and after, from the same EWTN + overrides.
const g = await payload.findGlobal({ slug: 'ewtnSchedule' })
const overrides: ScheduleInputs['overrides'] = []
const refs = (docs: typeof before) => docs.map((s) => ({ slug: s.slug, name: s.name, visible: !!s.visible, aliases: (s.aliases ?? []).map((a) => a.alias), producedBy: s.producedBy as never }))
const legacy = slotDocs.map((d) => ({ id: String(d.id), title: d.title, host: d.host || undefined, showSlug: before.find((s) => s.id === d.show)?.slug, days: d.days.map(Number), start: d.start, end: d.end, market: d.market, live: !!d.live, video: !!d.video, pledgeSegment: !!d.pledgeSegment, encore: false, effectiveFrom: d.effectiveFrom ? ymdOf(d.effectiveFrom) : undefined, effectiveTo: d.effectiveTo ? ymdOf(d.effectiveTo) : undefined }))
const from = chicagoWallToUtc(chicagoToday(), 0), to = chicagoWallToUtc(addDays(chicagoToday(), 14), 0)
const snap = (inputs: ScheduleInputs) => (['br', 'nola'] as const).map((m) => resolveSchedule(inputs, m, from, to).map((s) => `${m} ${new Date(s.start).toISOString()} ${s.title}`)).flat()
const beforeSnap = snap({ ewtn: (g.entries ?? []) as never, slots: [...slotsFromShows(before), ...legacy], overrides, shows: refs(before) })

console.table(moves.map((m) => ({ slot: m.slotId, title: m.title, to: m.target.kind === 'new' ? `NEW ${m.target.name}` : m.target.showName, renamed: m.renamed ? 'shows as show name' : '' })))
if (!apply) { console.log('Dry run. APPLY=1 to move.'); process.exit(0) }

const created = new Map<string, number>()
for (const m of moves) {
  let showId: number
  if (m.target.kind === 'existing') showId = m.target.showId
  else if (created.has(m.target.slug)) showId = created.get(m.target.slug)!
  else {
    const doc = await payload.create({ collection: 'shows', overrideAccess: true, context: { skipAirtimeOverlap: true }, data: { name: m.target.name, slug: m.target.slug, hosts: m.target.hosts, producedBy: 'ccm', visible: false, onDemandSource: 'none' } as never })
    showId = doc.id as number
    created.set(m.target.slug, showId)
  }
  const show = (await payload.findByID({ collection: 'shows', id: showId, depth: 0, overrideAccess: true })) as unknown as ShowWithAirtimes
  await payload.update({ collection: 'shows', id: showId, overrideAccess: true, context: { skipAirtimeOverlap: true }, data: { airtimes: [...(show.airtimes ?? []), m.airtime] } as never })
  await payload.delete({ collection: 'scheduleSlots', id: m.slotId, overrideAccess: true })
}

const after = await showDocs()
const afterSnap = snap({ ewtn: (g.entries ?? []) as never, slots: slotsFromShows(after), overrides, shows: refs(after) })
const gone = beforeSnap.filter((x) => !afterSnap.includes(x)), added = afterSnap.filter((x) => !beforeSnap.includes(x))
console.log(`Moved ${moves.length} slots; created ${created.size} shows: ${[...created.keys()].join(', ') || '—'}`)
console.log(gone.length || added.length ? `Schedule differences (expected only for renamed titles):\n- ${gone.join('\n- ')}\n+ ${added.join('\n+ ')}` : 'Schedule identical before and after.')
for (const s of after.filter((s) => s.airtimes?.length)) {
  const o = findOverlaps({ showId: s.id, showName: s.name, airtimes: s.airtimes! }, after)
  if (o.length) console.log(`Overlap to fix by hand — ${s.name}: ${o.join('; ')}`)
}
process.exit(0)
