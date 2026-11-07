import type { Config } from '@netlify/functions'

export default async () => {
  const res = await fetch(`${process.env.URL}/api/lab/cron?task=fetchEpisodes`, {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.JOBS_SECRET}` },
    signal: AbortSignal.timeout(25_000),
  })
  const body = await res.text()
  console.log('[cron-episodes]', res.status, body)
  if (!res.ok) throw new Error(`cron-episodes failed: ${res.status} ${body.slice(0, 200)}`)
}

export const config: Config = { schedule: '*/30 * * * *' }
