import type { Config } from '@netlify/functions'

// Every 30 min like the lab's launchd cron: importEwtn only does work once a night (after 2:00 AM CT) and retries failures.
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

export const config: Config = { schedule: '*/30 * * * *' }
