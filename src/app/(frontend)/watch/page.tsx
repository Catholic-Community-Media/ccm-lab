import Link from 'next/link'
import { EmbedFacade } from '@/components/EmbedFacade'
import { getEpisodes, getShowBySlug } from '@/lib/episodes/queries'
import { MYSTERY_LABEL, mysteriesFor } from '@/lib/rosary'
import { PauseRadioPrompt } from './PauseRadioPrompt'
import '../shows/shows.css'
import './watch.css'

export const metadata = { title: 'Watch — Catholic Community Media' }
export const revalidate = 1800

const YOUTUBE_CHANNEL = 'https://www.youtube.com/channel/UCEVPi5wlU0mjK7GyXcrUs9A'

export default async function WatchPage() {
  const [rosary, videos] = await Promise.all([getShowBySlug('rosary-hunt'), getEpisodes({ videoOnly: true, limit: 6 })])
  const videoItems = videos.filter((v) => v.videoId)
  return (
    <main className="page watch">
      <h1>Watch</h1>
      <PauseRadioPrompt />

      <section aria-label="Wake Up! live" className="watch__section">
        <h2>Wake Up! live</h2>
        <EmbedFacade src="https://www.lightcast.com/embed/player.php?id=53390&type=live" title="Wake Up! live" label="Watch Wake Up! live" />
        <p className="watch__note">Live weekday mornings. When we&rsquo;re off the air, the player shows the latest broadcast.</p>
      </section>

      {rosary ? (
        <section aria-label="Rosary" className="watch__section">
          <h2>Rosary</h2>
          <p className="watch__today">Today: {MYSTERY_LABEL[mysteriesFor(new Date())]}</p>
          <Link href="/shows/rosary-hunt" className="watch__link">Pray the Rosary with us &rarr;</Link>
        </section>
      ) : null}

      <section aria-label="Recent videos" className="watch__section">
        <h2>Recent videos</h2>
        {videoItems.length > 0 ? (
          <ul className="watch__grid">
            {videoItems.map((v) => (
              <li key={v.id}>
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
          <a href={YOUTUBE_CHANNEL} target="_blank" rel="noopener noreferrer" className="watch__link">Watch us on YouTube &rarr;</a>
        )}
      </section>
    </main>
  )
}
