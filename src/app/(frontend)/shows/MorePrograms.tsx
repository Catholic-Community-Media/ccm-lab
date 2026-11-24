import Image from 'next/image'
import Link from 'next/link'
import { SectionHeader } from '@/components/ui'
import type { ShowSummary } from '@/lib/episodes/types'

/** Up to 6 other visible shows, in name order, starting after the current show and wrapping around. */
export function pickMorePrograms(all: ShowSummary[], currentSlug: string, max = 6): ShowSummary[] {
  const sorted = [...all].sort((a, b) => a.name.localeCompare(b.name))
  const idx = sorted.findIndex((s) => s.slug === currentSlug)
  const rotated = idx < 0 ? sorted : [...sorted.slice(idx + 1), ...sorted.slice(0, idx)]
  return rotated.filter((s) => s.slug !== currentSlug).slice(0, max)
}

export function MorePrograms({ shows }: { shows: ShowSummary[] }) {
  if (!shows.length) return null
  return (
    <section aria-labelledby="more-h" className="more-programs">
      <SectionHeader id="more-h" title="More programs" moreHref="/shows" moreLabel="All shows" />
      <ul className="more-programs__list">
        {shows.map((s) => (
          <li key={s.id}>
            <Link href={`/shows/${s.slug}`} className="more-programs__link">
              {s.artworkUrl ? <Image className={`more-programs__art${s.artworkShape === 'wide' ? ' more-programs__art--wide' : ''}`} src={s.artworkUrl} alt="" width={s.artworkShape === 'wide' ? 455 : 256} height={256} sizes="(min-width: 900px) 25vw, 128px" /> : <span className="more-programs__art more-programs__art--empty" aria-hidden="true" />}
              <span className="more-programs__name">{s.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
