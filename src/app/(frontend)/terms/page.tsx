import { readFileSync } from 'node:fs'
import path from 'node:path'
import { Fragment } from 'react'
import { parseSimpleMarkdown } from '@/lib/simpleMarkdown'
import './terms.css'
import { Container, PageHero } from '@/components/ui'

export const metadata = { title: 'Terms of Use — Catholic Community Media' }

// Text supplied by CCM (from the eCatholic site), 2026-11-06. Moves into a Payload page in Plan 3.
const blocks = parseSimpleMarkdown(readFileSync(path.join(process.cwd(), 'src/content/terms-of-use.md'), 'utf8'))

export default function TermsPage() {
  return (
    <main className="legal">
      <PageHero kicker="Legal" title="Terms of Use" />
      <Container width="reading">
      {blocks.map((b, i) =>
        b.type === 'h2' ? (
          <h2 key={i} id={b.id}>
            {b.text}
          </h2>
        ) : b.type === 'h3' ? (
          <h3 key={i} id={b.id}>
            {b.text}
          </h3>
        ) : b.type === 'ol' ? (
          <ol key={i}>
            {b.items.map((it, j) => (
              <li key={j}>{it}</li>
            ))}
          </ol>
        ) : (
          <p key={i}>
            {b.lines.map((l, j) => (
              <Fragment key={j}>
                {j ? <br /> : null}
                {l}
              </Fragment>
            ))}
          </p>
        ),
      )}
      </Container>
    </main>
  )
}
