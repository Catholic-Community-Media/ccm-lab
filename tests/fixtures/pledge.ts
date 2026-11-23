import { chicagoWallToUtc } from '@/lib/schedule/chicago'
import type { Drive } from '@/lib/pledge/types'

/** Epoch ms for a Chicago wall-clock time. */
export const at = (ymd: string, hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return chicagoWallToUtc(ymd, h * 60 + m) }
export const iso = (ms: number) => new Date(ms).toISOString()
/** Fall 2027: Mon Oct 4 – Fri Oct 8, default 7–10 AM block, everything on Auto. */
export const drive = (o: Partial<Drive> = {}): Drive => ({
  id: 1, name: 'Fall 2027', startDate: '2027-10-04', endDate: '2027-10-08', goal: 25000, total: 0, giftCount: 0,
  clubs: [], zeffyUrl: null, liveBlock: { start: '07:00', end: '10:00' }, dayOverrides: [], phoneBr: null, phoneNola: null,
  thankYou: 'auto', thankYouDays: 7, driveOverride: 'auto', driveOverrideAt: null, driveOverrideBy: null,
  liveOverride: 'auto', liveUntil: null, liveOverrideAt: null, liveOverrideBy: null, numbersUpdatedAt: null, numbersUpdatedBy: null, ...o,
})
