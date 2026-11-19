import { getPayload } from 'payload'
import config from '@payload-config'
import { LiveButton } from './LiveButton'
import { UpcomingEvents } from '@/components/events/UpcomingEvents'
import { LatestNews } from '@/components/news/LatestNews'
import { TodayCard } from '@/components/liturgy/TodayCard'
import { getToday } from '@/lib/liturgy/queries'
import { getLatest } from '@/lib/news/queries'

export const revalidate = 3600

export default async function HomePage() {
  const payload = await getPayload({ config })
  const status = await payload.findGlobal({ slug: 'labStatus' })
  return (
    <main className="page">
      <h1>Catholic Community Media — Lab</h1>
      <LiveButton />
      <p data-testid="lab-message">{status.message}</p>
      <p className="muted">
        Last heartbeat:{' '}
        <time data-testid="heartbeat">
          {status.lastHeartbeat
            ? new Date(status.lastHeartbeat).toLocaleString('en-US', { timeZone: 'America/Chicago' })
            : 'never'}
        </time>
      </p>
      <TodayCard day={await getToday()} />
      <UpcomingEvents count={3} kind={null} title="Upcoming events" />
      <LatestNews title="Latest news" items={await getLatest(4, null)} moreHref="/news" />
    </main>
  )
}
