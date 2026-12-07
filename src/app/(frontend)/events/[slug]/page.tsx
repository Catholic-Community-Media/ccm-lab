import { mapQuery, whereLines } from '@/lib/events/where'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { isLegacyEventSlug } from '@/lib/site/legacyPaths'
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
import { Container, PageHero } from '@/components/ui'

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
  const { slug } = await params
  const found = await getEventBySlug(slug)
  if (!found) {
    // Old eCatholic event links (all past) land on the calendar instead of a 404.
    if (isLegacyEventSlug(slug)) permanentRedirect('/events')
    notFound()
  }
  const { event: e, upcoming } = found
  const img = e.image ? (
    <Image className="evpage__img" src={e.image.url} alt={e.image.alt} width={e.image.width ?? 1200} height={e.image.height ?? 800} sizes="(min-width: 60rem) 56rem, 100vw" priority />
  ) : null
  if (e.status === 'draft') {
    // An annual event waiting for next year's date: same page and link, no dates.
    return (
      <main className="evpage">
        <PageHero kicker="Event" title={e.title} />
        <Container width="reading">
        {img}
        <p className="evpage__when">{COPY.nextYear}</p>
        {e.summary ? <p className="evpage__lead">{e.summary}</p> : null}
        <p><Link href="/events">← All events</Link></p>
        <EventEditLink id={e.id} variant="float" />
        </Container>
      </main>
    )
  }
  if (!e.href.startsWith('/events/')) redirect(e.href)
  const first = expand(e, Date.parse(e.start), Date.parse(e.start) + 1)[0]
  const next = upcoming[0] ?? first
  const forms = e.register?.kind === 'form' ? await getPublicForms([e.register.formId]) : {}
  const rsvp = e.register?.kind === 'form' ? forms[e.register.formId] : null
  const where = whereLines(e)
  const map = mapQuery(e)
  return (
    <main className="evpage">
      <PageHero kicker="Event" title={e.title} />
      <Container width="reading">
      {img}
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
          {where.map((l, i) => <span key={i}>{i === 0 && e.location ? <strong>{l}</strong> : l}<br /></span>)}
          {map ? <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(map)}`} target="_blank" rel="noopener noreferrer">Map</a> : null}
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
      </Container>
    </main>
  )
}
