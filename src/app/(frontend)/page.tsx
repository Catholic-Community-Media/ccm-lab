import { getPayload } from 'payload'
import config from '@payload-config'
import { PrayerBlock } from '@/blocks/Prayer'
import { UpcomingEvents } from '@/components/events/UpcomingEvents'
import { TodayCard } from '@/components/liturgy/TodayCard'
import { LatestNews } from '@/components/news/LatestNews'
import { Container, SectionHeader } from '@/components/ui'
import { getEpisodes } from '@/lib/episodes/queries'
import { getToday } from '@/lib/liturgy/queries'
import { getLatest } from '@/lib/news/queries'
import { getPublicMenu } from '@/lib/site/queries'
import { getSiteChrome } from '@/lib/siteChrome'
import { withGiveButton } from '@/lib/siteChromeModel'
import { AppCard } from './home/AppCard'
import { HomeHero, type ShowArt } from './home/HomeHero'
import { MusicFeature } from './home/MusicFeature'
import { Newsletter } from './home/Newsletter'
import { OnNowStack } from './home/OnNowStack'
import { RecentEpisodes } from './home/RecentEpisodes'
import './home/home.css'

export const revalidate = 3600

// Mailchimp hosted signup (footer "Newsletter" link). Swap for an inline form once the list's form address is known.
const NEWSLETTER_HREF = 'https://eepurl.com/iibh1L'
const dayFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'long', day: 'numeric', year: 'numeric' })

/** Artwork of every visible show, by slug, so the hero can show the program on air. */
async function getShowArt(payload: Awaited<ReturnType<typeof getPayload>>): Promise<Record<string, ShowArt>> {
  const { docs } = await payload.find({
    collection: 'shows', depth: 1, limit: 500, pagination: false,
    where: { and: [{ visible: { equals: true } }, { artwork: { exists: true } }] },
    select: { slug: true, artwork: true, artworkShape: true },
  })
  const art: Record<string, ShowArt> = {}
  for (const d of docs) {
    const url = typeof d.artwork === 'object' ? d.artwork?.url : undefined
    if (d.slug && url) art[d.slug] = { src: url, wide: d.artworkShape === 'wide' }
  }
  return art
}

/** Home, per the Penpot "Home · Desktop 1440" board: hero → Today (on now | liturgy) → events | news → prayer → newsletter → episodes + app. */
export default async function HomePage() {
  const payload = await getPayload({ config })
  const [status, chrome, menu, episodes, today, news, showArt] = await Promise.all([
    payload.findGlobal({ slug: 'labStatus' }),
    getSiteChrome(),
    getPublicMenu(),
    getEpisodes({ limit: 4 }),
    getToday(),
    getLatest(3, null),
    getShowArt(payload),
  ])
  return (
    <main>
      <Container className="home">
        <HomeHero giveHref={withGiveButton(chrome, menu.give.main).quick.give.href} copy={chrome.hero} showArt={showArt} />

        <section className="home-today" aria-labelledby="home-today-title">
          <h2 id="home-today-title" className="home-today__title">Today · {dayFmt.format(new Date())}</h2>
          <div className="home-today__grid">
            <OnNowStack />
            <TodayCard day={today} />
          </div>
        </section>

        <MusicFeature />

        <div className="home-pair">
          <div className="home-panel"><UpcomingEvents count={3} kind={null} title="Event Calendar" /></div>
          <div className="home-panel"><LatestNews title="Latest News" items={news} moreHref="/news" /></div>
        </div>

        <div className="home-prayer"><PrayerBlock heading="Let us Pray For You" width="full" /></div>

        <Newsletter href={NEWSLETTER_HREF} />

        <SectionHeader title="Recent episodes" moreHref="/shows" moreLabel="All shows" />
        <div className="home-media">
          <RecentEpisodes episodes={episodes} />
          <AppCard ios={chrome.apps.ios} android={chrome.apps.android} roku={chrome.apps.roku} fireTv={chrome.apps.fireTv} />
        </div>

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
