import 'server-only'
import { addDays, chicagoParts, chicagoWallToUtc } from './chicago'
import { getScheduleInputs } from './queries'
import { resolveSchedule } from './resolve'
import { sameAirtimes, summarizeAirtimes, type AirtimeLine } from '@/lib/shows/airtimes'

/** Regular airtimes (weekly slots + EWTN, no one-offs) for the 7 days starting today in Chicago. */
export async function getRegularAirtimes(slug: string): Promise<{ market?: 'br' | 'nola'; lines: AirtimeLine[] }[]> {
  const inputs = { ...(await getScheduleInputs()), overrides: [] }
  const today = chicagoParts(Date.now()).ymd
  const from = chicagoWallToUtc(today, 0)
  const lookback = from - 12 * 3_600_000 // resolve earlier so programs straddling midnight keep their real start; summarize drops pre-`from` starts
  const to = chicagoWallToUtc(addDays(today, 7), 0)
  const br = summarizeAirtimes(resolveSchedule(inputs, 'br', lookback, to), slug, from)
  const nola = summarizeAirtimes(resolveSchedule(inputs, 'nola', lookback, to), slug, from)
  if (sameAirtimes(br, nola)) return br.length ? [{ lines: br }] : []
  return [{ market: 'br', lines: br }, { market: 'nola', lines: nola }].filter((m) => m.lines.length) as { market: 'br' | 'nola'; lines: AirtimeLine[] }[]
}
