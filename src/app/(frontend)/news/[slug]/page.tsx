import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { NewsCardView } from '@/components/news/NewsCard'
import { longNewsDate, renderTime } from '@/lib/news/format'
import { getSectionPage, getStory } from '@/lib/news/queries'
import '../news.css'
import { Container, PageHero } from '@/components/ui'

export const revalidate = 600
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }

const pageOf = (v?: string) => Math.max(1, Math.floor(Number(v)) || 1)

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  const section = await getSectionPage(slug, pageOf((await searchParams).page))
  if (section) return { title: `${section.section.name} — News — Catholic Community Media` }
  const s = await getStory(slug)
  if (!s) return { title: 'Not found — Catholic Community Media' }
  return {
    title: `${s.headline} — Catholic Community Media`, description: s.summary,
    openGraph: { title: s.headline, description: s.summary, type: 'article', ...(s.image ? { images: [{ url: s.image.url, alt: s.image.alt }] } : {}) },
  }
}

/** /news/<section> lists a section; /news/<story> is a CCM story. */
export default async function NewsSlugPage({ params, searchParams }: Props) {
  const { slug } = await params
  const page = pageOf((await searchParams).page)
  const section = await getSectionPage(slug, page)
  const now = renderTime()
  if (section) {
    const { cards, totalPages } = section
    return (
      <main className="news">
        <PageHero kicker="News" title={section.section.name} />
        <Container>
        {cards.length ? <div className="news-list">{cards.map((c) => <NewsCardView key={c.key} card={c} size="medium" now={now} headingLevel={2} />)}</div> : <p>No stories here yet.</p>}
        {totalPages > 1 ? (
          <nav className="news-pager" aria-label="Pages">
            {page > 1 ? <Link href={page === 2 ? `/news/${slug}` : `/news/${slug}?page=${page - 1}`}>← Newer</Link> : <span />}
            <span>Page {page} of {totalPages}</span>
            {page < totalPages ? <Link href={`/news/${slug}?page=${page + 1}`}>Older →</Link> : <span />}
          </nav>
        ) : null}
        </Container>
      </main>
    )
  }
  const s = await getStory(slug)
  if (!s) notFound()
  return (
    <main className="news">
      <PageHero kicker="News · From Catholic Community Media" title={s.headline} intro={<p className="news-story__meta">{s.byline ? <>By {s.byline} · </> : null}<time dateTime={s.publishedAt}>{longNewsDate(s.publishedAt)}</time></p>} />
      <Container width="reading">
      <article className="news-story">
        <p className="news-crumb"><Link href="/news">← All news</Link></p>
        {s.image ? (
          <div className="news-story__img">
            <Image src={s.image.url} alt={s.image.alt} width={s.image.width ?? 1200} height={s.image.height ?? 675} sizes="(min-width: 60rem) 52rem, 100vw" priority />
          </div>
        ) : null}
        {s.bodyHtml ? <div className="prose news-story__body" dangerouslySetInnerHTML={{ __html: s.bodyHtml }} /> : <p className="news-story__lead">{s.summary}</p>}
        {s.basedOn ? (
          <p className="news-credit">Based on reporting by <a href={s.basedOn.link} target="_blank" rel="noopener noreferrer">{s.basedOn.source || 'the original source'}<span aria-hidden="true"> ↗</span><span className="visually-hidden"> (opens in a new tab)</span></a></p>
        ) : null}
      </article>
      </Container>
    </main>
  )
}
