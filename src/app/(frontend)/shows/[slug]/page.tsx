import type { Metadata } from 'next'
import Image from 'next/image'
import { Button, Container, PageHero, SectionHeader } from '@/components/ui'
import { notFound, redirect } from 'next/navigation'
import { LayoutView } from '@/blocks/LayoutView'
import { EditThisPage } from '@/components/EditThisPage'
import { getShowExtras } from '@/lib/shows/extras'
import { EmbedFacade } from '@/components/EmbedFacade'
import { heroPlayerEmbed } from '@/lib/shows/heroPlayer'
import { heroPoster } from '@/lib/shows/heroPoster'
import { getEpisodes, getShowBySlug, getVisibleShows, isHiddenShow } from '@/lib/episodes/queries'
import { getRegularAirtimes } from '@/lib/schedule/airtimesQuery'
import { archiveLink } from '@/lib/shows/archiveLink'
import { attributionLine, isEwtnShow } from '@/lib/shows/network'
import { ewtnShowUrl } from '@/lib/shows/ewtnShowPage'
import { EpisodeList } from '../EpisodeList'
import { LocalProgramHero } from '../LocalProgramHero'
import { MorePrograms, pickMorePrograms } from '../MorePrograms'
import { RosaryMysteries } from '../RosaryMysteries'
import '../shows.css'

export const revalidate = 3600

type Props = { params: Promise<{ slug: string }> }

const MARKET_LABEL = { br: 'Baton Rouge', nola: 'New Orleans' } as const
const dateFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })

const KEYPAD: Record<string, string> = { a: '2', b: '2', c: '2', d: '3', e: '3', f: '3', g: '4', h: '4', i: '4', j: '5', k: '5', l: '5', m: '6', n: '6', o: '6', p: '7', q: '7', r: '7', s: '7', t: '8', u: '8', v: '8', w: '9', x: '9', y: '9', z: '9' }

/** "833-288-EWTN (3986)" -> tel:8332883986: drop the parenthetical keypad hint, map letters to keypad digits. */
function telHref(callIn: string) {
  const digits = callIn.replace(/\([^)]*\)/g, '').toLowerCase().replace(/[a-z]/g, (c) => KEYPAD[c]).replace(/\D/g, '')
  return `tel:${digits}`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const show = await getShowBySlug(slug)
  if (!show) return { title: 'Show not found' }
  return { title: `${show.name} — Catholic Community Media`, description: show.description?.slice(0, 160) }
}

export default async function ShowPage({ params }: Props) {
  const { slug } = await params
  const show = await getShowBySlug(slug)
  if (!show) {
    // Hidden (e.g. a seasonal EWTN program between seasons): temporary, since it may come back.
    if (await isHiddenShow(slug)) redirect('/shows')
    notFound()
  }
  const hasEpisodes = show.onDemandSource === 'podbean' || show.onDemandSource === 'youtube'
  const [episodes, airtimes, allShows, extras] = await Promise.all([
    hasEpisodes ? getEpisodes({ showSlug: slug, limit: 3 }) : null,
    getRegularAirtimes(slug),
    getVisibleShows(),
    getShowExtras(show.id),
  ])
  const archive = archiveLink(show)
  const attribution = attributionLine(show)
  const isEwtn = isEwtnShow(show)
  const ewtnEpisodes = !hasEpisodes && isEwtn ? show.ewtnRecent.slice(0, 3) : []
  const rosary = show.onDemandSource === 'lightcast' && show.mysteries.length > 0
  const vod = show.onDemandSource === 'lightcast' && !rosary && !!show.lightcastVodId
  const showEpisodes = (episodes?.length ?? 0) > 0 || ewtnEpisodes.length > 0
  const local = show.pageStyle === 'local'
  const heroPlayer = local ? heroPlayerEmbed(show) : null
  const heroStill = heroPlayer ? await heroPoster(show) : []
  const wide = show.artworkShape === 'wide'
  const airLines = airtimes.flatMap((g) => g.lines.map((l) => `${g.market ? `${MARKET_LABEL[g.market]} · ` : ''}${l.days} · ${l.time}${l.encore ? ' (Encore)' : ''}`))
  return (
    <main className="show">
      {local ? (
        <LocalProgramHero kicker={attribution ?? 'Local program'} title={show.name} hosts={show.hosts} description={show.description} banner={show.heroBannerUrl ?? show.artworkUrl} player={heroPlayer ? { ...heroPlayer, poster: heroStill } : null}>
          {airLines.length ? <ul className="local-hero__air" aria-label="When it airs">{airLines.map((a) => <li key={a}>{a}</li>)}</ul> : null}
          {show.callIn ? <p className="show__callin">Call in live: <a href={telHref(show.callIn)}>{show.callIn}</a></p> : null}
        </LocalProgramHero>
      ) : (
        <PageHero
          kicker={attribution ?? 'Show'}
          title={show.name}
          aside={show.artworkUrl ? <Image className={`show__art${wide ? ' show__art--wide' : ''}`} src={show.artworkUrl} alt="" width={wide ? 400 : 256} height={wide ? 225 : 256} priority /> : undefined}
          intro={
            show.hosts || show.description ? (
              <>
                {show.hosts ? <p className="show__hosts">{show.hosts}</p> : null}
                {show.description ? <p>{show.description}</p> : null}
              </>
            ) : undefined
          }
        />
      )}
      <Container>
      {!local && airtimes.length ? (
        <section aria-labelledby="air-h">
          <SectionHeader id="air-h" title="Hear it on Catholic Community Media" moreHref="/schedule" moreLabel="Full schedule" />
          {airtimes.map((g, i) => (
            <div key={g.market ?? i} className="show__airgroup">
              {g.market ? <h3 className="show__market">{MARKET_LABEL[g.market]}</h3> : null}
              <ul className="show__airtimes">
                {g.lines.map((l, j) => (
                  <li key={j}>{l.days} · {l.time}{l.encore ? ' (Encore)' : ''}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ) : null}
      {!local && show.callIn ? (
        <p className="show__callin">Call in live: <a href={telHref(show.callIn)}>{show.callIn}</a></p>
      ) : null}
      {extras ? (
        <section className="show__extras" aria-label="More about this show"><LayoutView layout={extras} /></section>
      ) : null}
      {showEpisodes || archive ? (
        <section aria-labelledby={showEpisodes ? 'eps-h' : undefined}>
          {showEpisodes ? <SectionHeader id="eps-h" title="Latest episodes" /> : null}
          {episodes?.length ? (
            <EpisodeList episodes={episodes} />
          ) : ewtnEpisodes.length ? (
            <ul className="ewtn-episodes">
              {ewtnEpisodes.map((e, i) => (
                <li key={i}>
                  <a className="ewtn-episodes__link" href={ewtnShowUrl(show.ewtnSlug ?? slug)} target="_blank" rel="noopener noreferrer">
                    <span className="ewtn-episodes__title">{e.title}</span>
                    <span className="ewtn-episodes__date">{dateFmt.format(new Date(`${e.date}T12:00:00Z`))}</span>
                    <span className="visually-hidden"> (opens EWTN)</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          {archive ? <Button className="show__archive" variant="ghost" href={archive.href} external>{archive.label}</Button> : null}
        </section>
      ) : null}
      {rosary ? (
        <RosaryMysteries />
      ) : vod ? (
        <EmbedFacade src={`https://www.lightcast.com/embed/player.php?id=${encodeURIComponent(show.lightcastVodId!)}&type=vod`} title={show.name} label={`Play ${show.name}`} aspect="audio" />
      ) : null}
      <MorePrograms shows={pickMorePrograms(allShows, slug)} />
      </Container>
      <EditThisPage showId={show.id} />
    </main>
  )
}
