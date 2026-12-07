import { SPECIAL } from '@/lib/schedule/labels'
import { addDays, ymdOf } from '@/lib/schedule/chicago'
import { responsesHref } from '@/lib/forms/email'
import { editorHref } from './editorNav'
import type { PageStatus } from './pageStatus'
import { dayLabel, relativeTime } from './time'

export const ATTENTION_MAX = 6
const OFF_RECENT_MS = 14 * 86_400_000
const ONE_OFF_WINDOW_DAYS = 7
const NEW_SHOW_MS = 30 * 86_400_000
const NEW_SHOW_ROWS = 2

export type OneOff = { id: number | string; title: string; date: string; endDate?: string | null }
export type EwtnStatus = { importedAt?: string | null; lastAttemptAt?: string | null; lastError?: string | null }
export type FormAttention = { failed: { id: number; formId: number; formTitle: string; createdAt: string }[]; noRecipients: { id: number; title: string }[] }
export type PrayerAttention = { toApprove: number; failed: number; noRecipients: boolean }
export type EventAttention = { submitted: number; contributed?: number; needsDate: { id: number; title: string }[] }
export type NewsAttention = { ready: number; failingFeeds: { id: number; name: string; error: string; lastSuccessAt?: string | null }[] }
export type NewShow = { id: number; name: string; producedBy?: string | null; createdAt: string }
/** Shows the nightly EWTN sync hid (off air) or brought back (src/lib/shows/offAir.ts); `at` is when. */
export type OffAirShowRow = { id: number; name: string; at: string }
export type OffAirAttention = { hidden: OffAirShowRow[]; back: OffAirShowRow[]; heldBack: number }
const OFF_AIR_RECENT_MS = 30 * 86_400_000
const BACK_ON_AIR_MS = 7 * 86_400_000

export type AttentionRow = { key: string; title: string; detail: string; href: string }

/** The last import attempt failed (an attempt after the last success, with an error). */
export const ewtnFailed = (g: EwtnStatus): boolean => !!g.lastError && (!g.importedAt || (!!g.lastAttemptAt && g.lastAttemptAt > g.importedAt))

const newest = (a: PageStatus, b: PageStatus) => b.updatedAt.localeCompare(a.updatedAt)

/**
 * Most urgent first: a failed EWTN import, then rule order 1 → 3 (spec §4), newest page / soonest change first within a rule. Capped at 6.
 */
export function buildNeedsAttention(i: { pages: PageStatus[]; oneOffs: OneOff[]; ewtn: EwtnStatus | null; forms?: FormAttention; prayer?: PrayerAttention; events?: EventAttention; news?: NewsAttention; newShows?: NewShow[]; offAir?: OffAirAttention; today: string; now: number }): AttentionRow[] {
  const rows: AttentionRow[] = []
  // A failed EWTN import affects the whole schedule, so it always comes first (it must never fall off the cap).
  if (i.ewtn && ewtnFailed(i.ewtn)) rows.push({ key: 'ewtn', title: 'The EWTN import failed', detail: i.ewtn.lastError ?? '', href: '/admin/globals/ewtnSchedule' })
  if (i.offAir?.heldBack) rows.push({ key: 'offairheld', title: `Off-air check held back (${i.offAir.heldBack} shows)`, detail: 'Last night’s EWTN sync found that many shows missing at once, so it hid none. Check the EWTN import.', href: '/admin/globals/ewtnSchedule' })
  for (const f of i.forms?.failed ?? []) rows.push({ key: `formfail:${f.id}`, title: `Form email failed: ${f.formTitle} #${f.id}`, detail: 'Nobody was emailed about this one — open it to follow up.', href: responsesHref(f.formId, f.id) })
  for (const f of i.forms?.noRecipients ?? []) rows.push({ key: `formnorecip:${f.id}`, title: `${f.title} has no recipients`, detail: 'Submissions are saved but nobody is emailed. Add recipients to the form.', href: `/admin/collections/forms/${f.id}` })
  const pr = i.prayer
  if (pr?.failed) rows.push({ key: 'prayerfail', title: `Prayer email failed for ${pr.failed} intention${pr.failed === 1 ? '' : 's'}`, detail: 'Some of the prayer team didn’t get it. Open the list to read it.', href: '/admin/prayer?range=7d' })
  if (pr?.noRecipients) rows.push({ key: 'prayernorecip', title: 'Prayer intentions have no recipients', detail: 'Intentions are saved but nobody is emailed. Add people in Prayer settings.', href: '/admin/globals/prayerSettings' })
  if (pr?.toApprove) rows.push({ key: 'prayerapprove', title: `${pr.toApprove} prayer intention${pr.toApprove === 1 ? '' : 's'} to approve`, detail: 'Names show on the website after you approve them.', href: '/admin/prayer?range=30d' })
  const ev = i.events
  if (ev?.submitted) rows.push({ key: 'eventsubmitted', title: `${ev.submitted} event${ev.submitted === 1 ? '' : 's'} submitted`, detail: 'Review the drafts, then publish the ones you want on the calendar.', href: '/admin/collections/events?where[status][equals]=draft&where[source][equals]=submission' })
  if (ev?.contributed) rows.push({ key: 'eventcontrib', title: `${ev.contributed} contributed event${ev.contributed === 1 ? '' : 's'} ready to review`, detail: 'Drafts from contributors. Check them, then publish.', href: '/admin/collections/events?where[status][equals]=draft&where[source][equals]=staff' })
  for (const e of ev?.needsDate ?? []) rows.push({ key: `eventdate:${e.id}`, title: `Set next year’s date: ${e.title}`, detail: 'It went back to Draft after it ended. Add the new dates, then publish.', href: `/admin/collections/events/${e.id}` })
  const nw = i.news
  if (nw?.ready) rows.push({ key: 'newsready', title: `${nw.ready} news ${nw.ready === 1 ? 'story' : 'stories'} ready to review`, detail: 'Read them, then publish the ones that are ready.', href: '/admin/collections/newsStories?where[status][equals]=ready' })
  // A feed is "failing" once it hasn't worked for a day (one bad fetch is normal).
  for (const f of (nw?.failingFeeds ?? []).filter((f) => !f.lastSuccessAt || i.now - Date.parse(f.lastSuccessAt) > 86_400_000)) {
    rows.push({ key: `newsfeed:${f.id}`, title: `News feed failing: ${f.name}`, detail: f.error, href: `/admin/collections/newsFeeds/${f.id}` })
  }
  for (const s of (i.offAir?.hidden ?? []).filter((s) => i.now - Date.parse(s.at) <= OFF_AIR_RECENT_MS)) {
    rows.push({ key: `offair:${s.id}`, title: `Hidden, off EWTN’s schedule: ${s.name}`, detail: 'Its page comes back by itself when EWTN airs it again. Tick Visible to show it now.', href: `/admin/collections/shows/${s.id}` })
  }
  for (const s of (i.offAir?.back ?? []).filter((s) => i.now - Date.parse(s.at) <= BACK_ON_AIR_MS)) {
    rows.push({ key: `backonair:${s.id}`, title: `Back on air: ${s.name}`, detail: 'EWTN is airing it again, so its page is visible again. Check it’s up to date.', href: `/admin/collections/shows/${s.id}` })
  }
  for (const p of i.pages.filter((p) => p.draftChanges).sort(newest)) {
    rows.push({ key: `draft:${p.id}`, title: `${p.name} — unpublished changes`, detail: `Saved ${relativeTime(p.updatedAt, i.now)}. Publish when it’s ready.`, href: editorHref({ kind: 'page', id: p.id }, 'home') })
  }
  for (const p of i.pages.filter((p) => !p.draftChanges && p.state === 'off' && i.now - Date.parse(p.updatedAt) <= OFF_RECENT_MS).sort(newest)) {
    rows.push({ key: `off:${p.id}`, title: `${p.name} is Off`, detail: 'Finished but not switched on? Set it to In menu or Hidden in Menu & pages.', href: editorHref({ kind: 'page', id: p.id }, 'home') })
  }
  const last = addDays(i.today, ONE_OFF_WINDOW_DAYS)
  const soon = i.oneOffs
    .flatMap((o) => {
      const start = ymdOf(o.date)
      const end = o.endDate ? ymdOf(o.endDate) : null
      if (start >= i.today && start <= last) return [{ o, when: start, verb: 'starts' }]
      if (end && end >= i.today && end <= last) return [{ o, when: end, verb: 'ends' }]
      return []
    })
    .sort((a, b) => a.when.localeCompare(b.when))
  for (const s of soon) rows.push({ key: `oneoff:${s.o.id}`, title: `${s.o.title} — ${s.verb} ${dayLabel(s.when)}`, detail: SPECIAL.attentionDetail, href: `/admin/collections/scheduleOverrides/${s.o.id}` })
  // New-show rows go last (and are capped) so EWTN stubs and hidden seeded shows never crowd out drafts or upcoming specials.
  const fresh = (i.newShows ?? []).filter((s) => i.now - Date.parse(s.createdAt) <= NEW_SHOW_MS).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  for (const s of fresh.slice(0, NEW_SHOW_ROWS)) {
    rows.push(s.producedBy === 'ewtn'
      ? { key: `newshow:${s.id}`, title: `New EWTN program: ${s.name}`, detail: "Found in EWTN's schedule. Fill from EWTN and show its page if you want one.", href: `/admin/collections/shows/${s.id}` }
      : { key: `newshow:${s.id}`, title: `Show page not filled in yet: ${s.name}`, detail: "It's on the schedule. Add artwork and a description, then make its page visible.", href: `/admin/collections/shows/${s.id}` })
  }
  if (fresh.length > NEW_SHOW_ROWS) rows.push({ key: 'newshow:more', title: `${fresh.length - NEW_SHOW_ROWS} more new shows to look at`, detail: 'Hidden shows added in the last 30 days.', href: '/admin/collections/shows?where[visible][equals]=false' })
  return rows.slice(0, ATTENTION_MAX)
}

/** Special programming that touches this week (today … today+6). */
export function changesThisWeek(oneOffs: OneOff[], today: string): number {
  const last = addDays(today, 6)
  return oneOffs.filter((o) => {
    const start = ymdOf(o.date)
    const end = o.endDate ? ymdOf(o.endDate) : start
    return start <= last && end >= today
  }).length
}
