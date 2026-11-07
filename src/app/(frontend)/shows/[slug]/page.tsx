import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { EmbedFacade } from '@/components/EmbedFacade'
import { getEpisodes, getShowBySlug } from '@/lib/episodes/queries'
import { EpisodeList } from '../EpisodeList'
import { RosaryMysteries } from '../RosaryMysteries'
import '../shows.css'

export const revalidate = 3600

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const show = await getShowBySlug(slug)
  return { title: show ? `${show.name} — Catholic Community Media` : 'Show not found' }
}

export default async function ShowPage({ params }: Props) {
  const { slug } = await params
  const show = await getShowBySlug(slug)
  if (!show) notFound()
  const episodes = show.onDemandSource === 'podbean' || show.onDemandSource === 'youtube' ? await getEpisodes({ showSlug: slug, limit: 20 }) : null
  return (
    <main className="page show">
      <header className="show__head">
        {show.artworkUrl ? <Image className="show__art" src={show.artworkUrl} alt="" width={192} height={192} priority /> : null}
        <div>
          <h1>{show.name}</h1>
          {show.hosts ? <p className="show__hosts">{show.hosts}</p> : null}
          {show.description ? <p>{show.description}</p> : null}
          {show.onDemandSource === 'podbean' && show.externalUrl ? (
            <a className="show__archive" href={show.externalUrl} target="_blank" rel="noopener noreferrer">Full archive on Podbean →</a>
          ) : null}
        </div>
      </header>
      {episodes ? (
        <section aria-labelledby="eps-h">
          <h2 id="eps-h">Episodes</h2>
          <EpisodeList episodes={episodes} />
        </section>
      ) : show.onDemandSource === 'lightcast' && show.mysteries.length ? (
        <RosaryMysteries />
      ) : show.onDemandSource === 'lightcast' && show.lightcastVodId ? (
        <EmbedFacade src={`https://www.lightcast.com/embed/player.php?id=${encodeURIComponent(show.lightcastVodId)}&type=vod`} title={show.name} label={`Play ${show.name}`} aspect="audio" />
      ) : null}
    </main>
  )
}
