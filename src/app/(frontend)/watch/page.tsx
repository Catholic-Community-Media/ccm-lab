import { EmbedFacade } from '@/components/EmbedFacade'
import { Button, Container, PageHero, SectionHeader } from '@/components/ui'
import { getEpisodes, getShowBySlug } from '@/lib/episodes/queries'
import { MYSTERY_LABEL, mysteriesFor } from '@/lib/rosary'
import { PauseRadioPrompt } from './PauseRadioPrompt'
import { WakeUpLive } from './WakeUpLive'
import '../shows/shows.css'
import './watch.css'

export const metadata = { title: 'Watch — Catholic Community Media' }
export const revalidate = 1800

const YOUTUBE_CHANNEL = 'https://www.youtube.com/channel/UCEVPi5wlU0mjK7GyXcrUs9A'

export default async function WatchPage() {
  const [rosary, videos] = await Promise.all([
    getShowBySlug('rosary-hunt'),
    getEpisodes({ videoOnly: true, limit: 6 }),
  ])
  const videoItems = videos.filter((v) => v.videoId)
  return (
    <main className="watch">
      <PageHero
        kicker="Video"
        title="Watch"
        intro={<p>Wake Up! live every weekday morning, the Rosary, and our latest videos.</p>}
      />
      <Container>
        <PauseRadioPrompt />

        <WakeUpLive />

        {rosary ? (
          <section aria-label="Rosary" className="watch__section">
            <SectionHeader title="Rosary" />
            <div className="ui-card watch__rosary">
              <p className="watch__today">Today: {MYSTERY_LABEL[mysteriesFor(new Date())]}</p>
              <Button href="/shows/rosary-hunt">Pray the Rosary with us</Button>
            </div>
          </section>
        ) : null}

        <section aria-label="Recent videos" className="watch__section">
          <SectionHeader title="Recent videos" />
          {videoItems.length > 0 ? (
            <ul className="watch__grid">
              {videoItems.map((v) => (
                <li key={v.id} className="ui-card watch__video">
                  <EmbedFacade
                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.videoId!)}?autoplay=1`}
                    title={v.title}
                    label={`Play video: ${v.title}`}
                    poster={v.artworkUrl}
                  />
                  <p className="watch__vtitle">{v.title}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Button href={YOUTUBE_CHANNEL} external variant="ghost">
              Watch us on YouTube
            </Button>
          )}
        </section>
      </Container>
    </main>
  )
}
