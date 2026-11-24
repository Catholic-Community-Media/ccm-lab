import { Card, CardGrid, Chip, Container, PageHero } from '@/components/ui'
import { getVisibleShows } from '@/lib/episodes/queries'
import './shows.css'

export const metadata = { title: 'Shows — Catholic Community Media' }
export const revalidate = 3600

export default async function ShowsPage() {
  const shows = await getVisibleShows()
  return (
    <main className="shows">
      <PageHero kicker="Programs" title="Shows" intro={<p>Local programs from our studio and the best of EWTN, on air and on demand.</p>} />
      <Container>
        <CardGrid as="ul" min="13rem">
          {shows.map((s) => (
            <li key={s.id} className="show-card">
              <Card
                href={`/shows/${s.slug}`}
                media={s.artworkUrl ? { src: s.artworkUrl, alt: '' } : null}
                ratio={s.artworkShape === 'wide' ? 'media' : 'square'}
                title={s.name}
                level={2}
                chip={s.producedBy !== 'ccm' ? <Chip kind="category">National</Chip> : undefined}
                meta={s.hosts || undefined}
              />
            </li>
          ))}
        </CardGrid>
      </Container>
    </main>
  )
}
