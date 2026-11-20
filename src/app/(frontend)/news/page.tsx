import type { Metadata } from 'next'
import Link from 'next/link'
import { NewsCardView } from '@/components/news/NewsCard'
import { renderTime } from '@/lib/news/format'
import { getFrontPage } from '@/lib/news/queries'
import './news.css'
import { Container, PageHero } from '@/components/ui'

export const revalidate = 600
export const metadata: Metadata = { title: 'News — Catholic Community Media', description: 'Catholic news from Baton Rouge, the Gulf Coast, the U.S. Church and the Vatican, and stories from Catholic Community Media.' }

/** BBC-style front page (spec §6): lead, four secondary, then a row per section. */
export default async function NewsPage() {
  const { lead, secondary, rows } = await getFrontPage()
  const now = renderTime()
  return (
    <main className="news">
      <PageHero kicker="Catholic news" title="News" intro={<p>Local, national and world news from trusted Catholic sources.</p>} />
      <Container width="wide">
      {!lead ? <p>No news yet. Check back soon.</p> : (
        <>
          <div className="news-top">
            <NewsCardView card={lead} size="lead" now={now} headingLevel={2} />
            {secondary.length ? <div className="news-grid">{secondary.map((c) => <NewsCardView key={c.key} card={c} size="small" now={now} />)}</div> : null}
          </div>
          {rows.map(({ section, cards }) => (
            <section key={section.id} className="news-row" aria-labelledby={`news-row-${section.slug}`}>
              <div className="news-row__head">
                <h2 id={`news-row-${section.slug}`}>{section.name}</h2>
                <Link href={`/news/${section.slug}`} className="news-row__more">More from {section.name} →</Link>
              </div>
              <div className="news-row__cards">
                {cards.map((c, i) => <NewsCardView key={c.key} card={c} size={i === 0 ? 'medium' : 'small'} now={now} />)}
              </div>
            </section>
          ))}
        </>
      )}
      </Container>
    </main>
  )
}
