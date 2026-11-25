import type { AnnouncementPublic } from './types'

/** Whether the strip shows now. Starts inclusive, Ends exclusive; instants, so no time-zone maths. */
export function announcementVisible(a: Pick<AnnouncementPublic, 'startsAt' | 'endsAt' | 'hideDuringPledge' | 'key'>, ctx: { now: number; pledgeShowing: boolean; dismissedKey: string | null }): boolean {
  const s = a.startsAt ? Date.parse(a.startsAt) : NaN
  const e = a.endsAt ? Date.parse(a.endsAt) : NaN
  if (Number.isFinite(s) && ctx.now < s) return false
  if (Number.isFinite(e) && ctx.now >= e) return false
  if (a.hideDuringPledge && ctx.pledgeShowing) return false
  return ctx.dismissedKey !== a.key
}

/** Short stable hash (djb2, base36) of the notice's content: any edit to text, icon or style brings it back for readers who closed it. */
export function announcementKey(text: unknown, icon: string, tone: string): string {
  const str = JSON.stringify([text ?? null, icon, tone])
  let h = 5381
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

/** The pledge banner is on screen for any drive state except off (live, off-air, ended thank-you). */
export const pledgeShowing = (p: { state?: string; drive?: unknown } | null | undefined): boolean => !!p?.drive && p.state !== 'off'
