import type { Metadata } from 'next'
import Link from 'next/link'
import { NewsCardView } from '@/components/news/NewsCard'
import { renderTime } from '@/lib/news/format'
import { getReflections } from '@/lib/news/queries'
import '../news/news.css'
import { Container, PageHero } from '@/components/ui'

export const revalidate = 600
export const metadata: Metadata = {
  title: 'Gospel Reflections — Catholic Community Media',
  description: 'Reflections on the daily Gospel from Catholic Community Media.',
  alternates: { types: { 'application/rss+xml': '/reflections/feed.xml' } },
}

/** The Gospel reflections blog: newest reflection date first. With none, just the heading and a short line (no placeholder cards). */
export default async function ReflectionsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(1, Math.floor(Number((await searchParams).page)) || 1)
  const { cards, totalPages } = await getReflections(page)
  const now = renderTime()
  return (
    <main className="news">
      <PageHero kicker="Daily Gospel" title="Gospel Reflections" intro={<p>A short reflection on each day’s Gospel.</p>} />
      <Container width="wide">
      {cards.length ? <div className="news-list">{cards.map((c) => <NewsCardView key={c.key} card={c} size="medium" now={now} headingLevel={2} />)}</div> : <p>No reflections yet.</p>}
      {totalPages > 1 ? (
        <nav className="news-pager" aria-label="Pages">
          {page > 1 ? <Link href={page === 2 ? '/reflections' : `/reflections?page=${page - 1}`}>← Newer</Link> : <span />}
          <span>Page {page} of {totalPages}</span>
          {page < totalPages ? <Link href={`/reflections?page=${page + 1}`}>Older →</Link> : <span />}
        </nav>
      ) : null}
      </Container>
    </main>
  )
}
