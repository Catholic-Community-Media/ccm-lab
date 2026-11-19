import { getMarkets } from '@/lib/getMarkets'
import '@/components/schedule/schedule.css'
import { ListenHero } from './ListenHero'
import { MusicStationCard } from './MusicStation'
import { TodaySchedule } from './TodaySchedule'
import './listen.css'

export const metadata = { title: 'Listen Live — Catholic Community Radio' }
export const revalidate = 3600

export default async function ListenPage() {
  const markets = await getMarkets()
  const backupUrl = markets[0]?.backupPlayerUrl
  return (
    <main className="page listen">
      <ListenHero />
      <div className="listen__info">
        <TodaySchedule />
        <MusicStationCard />
        <section className="listen__box" aria-labelledby="on-your-radio">
          <h2 id="on-your-radio">On your radio</h2>
          {markets.map((m) => (
            <div key={m.key} className="listen__market">
              <h3>{m.name}</h3>
              <ul className="freq">
                {m.frequencies.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
        <details className="listen__box listen__basic">
          <summary>Having trouble? Use the basic player</summary>
          {markets.map((m) => (
            <figure key={m.key}>
              <figcaption>{m.name}</figcaption>
              <audio controls preload="none" src={m.streamUrl} />
            </figure>
          ))}
          {backupUrl ? (
            <p>
              Still no sound? <a href={backupUrl}>Open the StreamGuys player</a>.
            </p>
          ) : null}
        </details>
      </div>
    </main>
  )
}
