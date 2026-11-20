import { getPayload } from 'payload'
import config from '@payload-config'
import { UpcomingEvents } from '@/components/events/UpcomingEvents'
import { LatestNews } from '@/components/news/LatestNews'
import { TodayCard } from '@/components/liturgy/TodayCard'
import { Container, SectionHeader } from '@/components/ui'
import { getEpisodes } from '@/lib/episodes/queries'
import { getToday } from '@/lib/liturgy/queries'
import { getLatest } from '@/lib/news/queries'
import { getSiteChrome } from '@/lib/siteChrome'
import { AppCard } from './home/AppCard'
import { HomeHero } from './home/HomeHero'
import { RecentEpisodes } from './home/RecentEpisodes'
import './home/home.css'

export const revalidate = 3600

/** Home, AV-first (spec §6b): live + give → recent episodes + app → today → events → news. */
export default async function HomePage() {
  const payload = await getPayload({ config })
  const [status, settings, chrome, episodes, today, news] = await Promise.all([
    payload.findGlobal({ slug: 'labStatus' }),
    payload.findGlobal({ slug: 'siteSettings' }),
    getSiteChrome(),
    getEpisodes({ limit: 10 }),
    getToday(),
    getLatest(3, null),
  ])
  return (
    <main>
      <HomeHero giveHref={chrome.quick.give.href} />
      <Container className="home-body">
        <SectionHeader title="Recent episodes" moreHref="/shows" moreLabel="All shows" />
        <div className="home-media">
          <RecentEpisodes episodes={episodes} />
          <AppCard ios={settings.appIosUrl} android={settings.appAndroidUrl} roku={settings.appRokuUrl} fireTv={settings.appFireTvUrl} />
        </div>
        <TodayCard day={today} />
        <UpcomingEvents count={3} kind={null} title="Upcoming events" />
        <LatestNews title="Latest news" items={news} moreHref="/news" />
        <p className="home-status">
          <span data-testid="lab-message">{status.message}</span> · Last heartbeat:{' '}
          <time data-testid="heartbeat">
            {status.lastHeartbeat ? new Date(status.lastHeartbeat).toLocaleString('en-US', { timeZone: 'America/Chicago' }) : 'never'}
          </time>
        </p>
      </Container>
    </main>
  )
}
