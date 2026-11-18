import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getEventBySlug } from '@/lib/events/queries'
import { getPublicForms } from '@/lib/forms/queries'
import { expand } from '@/lib/events/recur'
import { COPY } from '@/lib/events/types'
import { FormBlock } from '@/blocks/Form'
import '@/blocks/blocks.css'
import { formatWhen } from '../format'
import { RegisterBox } from './RegisterBox'
import { EventEditLink } from '@/components/events/EventEditLink'
import '../events.css'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getEventBySlug((await params).slug)
  if (!found) return { title: 'Event not found — Catholic Community Media' }
  return {
    title: `${found.event.title} — Events — Catholic Community Media`,
    description: found.event.summary || undefined,
    ...(found.event.status === 'draft' ? { robots: { index: false } } : {}),
  }
}

export default async function EventPage({ params }: Props) {
  const found = await getEventBySlug((await params).slug)
  if (!found) notFound()
  const { event: e, upcoming } = found
  const img = e.image ? (
    <Image className="evpage__img" src={e.image.url} alt={e.image.alt} width={e.image.width ?? 1200} height={e.image.height ?? 800} sizes="(min-width: 60rem) 56rem, 100vw" priority />
  ) : null
  if (e.status === 'draft') {
    // An annual event waiting for next year's date: same page and link, no dates.
    return (
      <main className="page evpage">
        {img}
        <h1>{e.title}</h1>
        <p className="evpage__when">{COPY.nextYear}</p>
        {e.summary ? <p className="evpage__lead">{e.summary}</p> : null}
        <p><Link href="/events">← All events</Link></p>
        <EventEditLink id={e.id} variant="float" />
      </main>
    )
  }
  if (!e.href.startsWith('/events/')) redirect(e.href)
  const first = expand(e, Date.parse(e.start), Date.parse(e.start) + 1)[0]
  const next = upcoming[0] ?? first
  const forms = e.register?.kind === 'form' ? await getPublicForms([e.register.formId]) : {}
  const rsvp = e.register?.kind === 'form' ? forms[e.register.formId] : null
  const where = [e.location, [e.city, [e.state, e.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ')].filter(Boolean)
  const mapQuery = encodeURIComponent([e.location, e.city, `${e.state} ${e.zip}`.trim()].filter(Boolean).join(', '))
  return (
    <main className="page evpage">
      {img}
      <h1>{e.title}</h1>
      {e.kind === 'ccm' ? <p><span className="evbadge">{COPY.badge}</span></p> : null}
      {next ? <p className="evpage__when">{formatWhen(next)}</p> : null}
      {e.repeat !== 'none' && upcoming.length > 1 ? (
        <section className="evpage__more" aria-labelledby="ev-more">
          <h2 id="ev-more">More dates</h2>
          <ul>{upcoming.slice(1, 7).map((o) => <li key={o.occurrenceDate}>{formatWhen(o)}</li>)}</ul>
        </section>
      ) : null}
      {where.length ? (
        <p className="evpage__where">
          {where.map((l, i) => <span key={i}>{l}<br /></span>)}
          <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer">Map</a>
        </p>
      ) : null}
      {e.summary ? <p className="evpage__lead">{e.summary}</p> : null}
      {e.descriptionHtml ? <div className="evpage__body prose" dangerouslySetInnerHTML={{ __html: e.descriptionHtml }} /> : null}
      {e.register ? (
        <RegisterBox register={e.register}>{rsvp ? <FormBlock def={rsvp} heading="RSVP" /> : null}</RegisterBox>
      ) : null}
      <p className="evpage__links">
        <a href={`/api/event-calendar/ics/${e.slug}`}>Add to calendar (.ics)</a>
        <Link href="/events">← All events</Link>
      </p>
      <EventEditLink id={e.id} variant="float" />
    </main>
  )
}
