import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ReflectionTile } from '@/components/news/ReflectionTile'
import { ShareButton } from '@/components/share/ShareButton'
import { isYmd, longDate, usccbReadingsUrl } from '@/lib/news/reflection'
import { getReflection } from '@/lib/news/queries'
import '../../news/news.css'
import '@/components/news/news-card.css'
import { Container, PageHero } from '@/components/ui'

export const revalidate = 600
const absolute = (p: string) => new URL(p, process.env.SITE_URL || 'https://catholiccommunityradio.org').toString()
type Props = { params: Promise<{ date: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params
  const r = isYmd(date) ? await getReflection(date) : null
  if (!r) return { title: 'Not found — Catholic Community Media' }
  const description = r.summary || `${longDate(date)} · ${r.reflection?.citation ?? ''}`
  return { title: `${r.headline} — Catholic Community Media`, description, openGraph: { title: r.headline, description, type: 'article', ...(r.image ? { images: [{ url: absolute(r.image.url), alt: r.image.alt }] } : {}) } }
}

/** One Gospel reflection: the citation and a link to the day's readings at USCCB — never the Scripture text itself. */
export default async function ReflectionPage({ params }: Props) {
  const { date } = await params
  if (!isYmd(date)) notFound()
  const r = await getReflection(date)
  if (!r) notFound()
  const citation = r.reflection?.citation ?? ''
  return (
    <main className="news">
      <PageHero kicker="Gospel Reflection" title={r.headline} intro={<p className="news-story__meta">{longDate(date)}</p>} />
      <Container width="reading">
      <article className="news-story">
        <div className="news-story__top">
          <p className="news-crumb"><Link href="/reflections">← All reflections</Link></p>
          <ShareButton url={absolute(`/reflections/${date}`)} title={r.headline} text={r.summary || undefined} />
        </div>
        <p className="reflection-citation">
          {citation ? <><strong>{citation}</strong> · </> : null}
          <a href={usccbReadingsUrl(date)} target="_blank" rel="noopener noreferrer">Read the Gospel at USCCB<span aria-hidden="true"> ↗</span><span className="visually-hidden"> (opens bible.usccb.org)</span></a>
        </p>
        <div className="news-story__img">
          {r.image
            ? <Image src={r.image.url} alt={r.image.alt} width={r.image.width ?? 1200} height={r.image.height ?? 675} sizes="(min-width: 60rem) 46rem, 100vw" priority />
            : <ReflectionTile ymd={date} citation={citation} lit={r.reflection?.lit} />}
        </div>
        {r.byline ? <p className="news-story__meta">By {r.byline}</p> : null}
        {r.bodyHtml ? <div className="prose news-story__body" dangerouslySetInnerHTML={{ __html: r.bodyHtml }} /> : null}
        <div className="news-story__share"><ShareButton url={absolute(`/reflections/${date}`)} title={r.headline} text={r.summary || undefined} /></div>
      </article>
      </Container>
    </main>
  )
}
