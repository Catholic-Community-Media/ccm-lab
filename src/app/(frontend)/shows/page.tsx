import Image from 'next/image'
import Link from 'next/link'
import { getVisibleShows } from '@/lib/episodes/queries'
import './shows.css'

export const metadata = { title: 'Shows — Catholic Community Media' }
export const revalidate = 3600

export default async function ShowsPage() {
  const shows = await getVisibleShows()
  return (
    <main className="page shows">
      <h1>Shows</h1>
      <ul className="show-grid">
        {shows.map((s) => {
          const inner = (
            <>
              {s.artworkUrl ? <Image className="show-card__art" src={s.artworkUrl} alt="" width={160} height={160} /> : <span className="show-card__art show-card__art--empty" aria-hidden="true" />}
              <span className="show-card__text">
                <span className="show-card__name">{s.name}</span>
                {s.hosts ? <span className="show-card__hosts">{s.hosts}</span> : null}
                {s.kind === 'national' ? <span className="chip">National</span> : null}
              </span>
            </>
          )
          return (
            <li key={s.id} className="show-card">
              {s.kind === 'national' && s.externalUrl ? (
                <a href={s.externalUrl} target="_blank" rel="noopener noreferrer" className="show-card__link">{inner}</a>
              ) : (
                <Link href={`/shows/${s.slug}`} className="show-card__link">{inner}</Link>
              )}
            </li>
          )
        })}
      </ul>
    </main>
  )
}
