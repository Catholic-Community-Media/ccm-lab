import type { Config } from '@netlify/functions'

// Hourly 07:00–12:00 UTC (1/2–6/7 AM Central across DST). importEwtn is a no-op until it is due after 2:00 AM CT,
// so the early runs cost nothing and the later ones retry a failure.
export default async () => {
  const res = await fetch(`${process.env.URL}/api/lab/cron?task=importEwtn`, {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.JOBS_SECRET}` },
    signal: AbortSignal.timeout(25_000),
  })
  const body = await res.text()
  console.log('[cron-ewtn]', res.status, body)
  if (!res.ok) throw new Error(`cron-ewtn failed: ${res.status} ${body.slice(0, 200)}`)
}

export const config: Config = { schedule: '0 7-12 * * *' }
