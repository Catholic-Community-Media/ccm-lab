import type { Metadata } from 'next'
import { Button, Card, CardGrid, Chip, Container, PageHero, SectionHeader } from '@/components/ui'
import { SEASON_COLORS } from '@/lib/liturgy/colors'

export const metadata: Metadata = { title: 'Design kit', robots: { index: false } }

const LOGO = { src: '/icons/ccr-logo-blue-bg-512x512.png', alt: '' }

/** Every shared UI piece in one place, for reviewing the kit in light and dark (Plan 14). */
export default function DesignKitPage() {
  return (
    <main>
      <PageHero kicker="Plan 14" title="Design kit" intro={<p>Every shared piece of the public site. Switch your device to dark mode to check the dark palette.</p>} />
      <Container>
        <SectionHeader kicker="Cards" title="Card grid" moreHref="/shows" />
        <CardGrid>
          <Card href="/shows" media={LOGO} kicker="Local show" title="Card with a picture" meta="Weekdays 7–9 AM" />
          <Card href="/shows" media={null} title="Card without a picture" meta="Empty media tile" />
          <Card href="https://www.ewtn.com" external media={LOGO} title="External card" meta="Opens in a new tab" />
          <Card href="/listen" chip={<Chip kind="onair">On air</Chip>} title="Card with an on-air chip" meta="Now playing" />
        </CardGrid>

        <SectionHeader title="Lead card" />
        <Card href="/news" media={LOGO} variant="lead" kicker="Top story" title="A lead card puts the picture beside the text on desktop" meta="Catholic News Agency · Nov 20" />

        <SectionHeader title="Compact square cards" />
        <CardGrid min="10rem">
          {['One', 'Two', 'Three', 'Four', 'Five'].map((n) => (
            <Card key={n} href="/shows" media={LOGO} ratio="square" variant="compact" title={`Episode ${n}`} meta="Nov 20" />
          ))}
        </CardGrid>

        <SectionHeader kicker="Actions" title="Buttons" />
        <div className="cluster">
          <Button>Primary</Button>
          <Button variant="give">Give now</Button>
          <Button variant="live">Live</Button>
          <Button variant="ghost">Ghost</Button>
        </div>
        <div className="cluster" style={{ marginTop: 'var(--space-4)' }}>
          <Button size="lg">Play live radio</Button>
          <Button size="lg" variant="give">Give now</Button>
          <Button href="/listen" variant="ghost">Link button</Button>
        </div>

        <SectionHeader kicker="Labels" title="Chips" />
        <div className="cluster">
          <Chip kind="onair">On air now</Chip>
          <Chip kind="category">Vatican &amp; World</Chip>
          {(Object.keys(SEASON_COLORS) as (keyof typeof SEASON_COLORS)[]).map((c) => (
            <Chip key={c} kind="liturgical" color={SEASON_COLORS[c].accent}>
              {SEASON_COLORS[c].label}
            </Chip>
          ))}
        </div>

        <SectionHeader kicker="Layout" title="Reading width" />
      </Container>
      <Container width="reading">
        <p>
          The reading column keeps lines to about seventy characters, which is where long text is most comfortable. News stories, reflections, terms and
          show descriptions use it; grids and the schedule use the wide column.
        </p>
      </Container>
    </main>
  )
}
