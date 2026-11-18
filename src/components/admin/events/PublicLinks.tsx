'use client'
import { useDocumentInfo, useFormFields } from '@payloadcms/ui'

const monthOf = (iso: unknown) => {
  if (typeof iso !== 'string' || !iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  const ym = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit' }).format(d)
  return ym.slice(0, 7)
}
const link = { display: 'flex', alignItems: 'center', minHeight: 44, fontWeight: 700 } as const

/** Sidebar on an event: jump to the public calendar (on the event's month) and the event's own page. */
export function PublicLinks() {
  const { id } = useDocumentInfo()
  const slug = useFormFields(([f]) => f.slug?.value) as string | undefined
  const status = useFormFields(([f]) => f.status?.value) as string | undefined
  const start = useFormFields(([f]) => f.start?.value)
  const month = monthOf(start)
  const q = month ? `?month=${month}` : ''
  return (
    <div style={{ margin: '0 0 1.5rem' }}>
      <a href={`/calendar${q}`} target="_blank" rel="noopener noreferrer" style={link}>View public calendar ↗</a>
      <a href={`/events${q}`} target="_blank" rel="noopener noreferrer" style={link}>View event list ↗</a>
      {id && slug && status === 'published' ? <a href={`/events/${slug}`} target="_blank" rel="noopener noreferrer" style={link}>View this event ↗</a> : null}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/admin/events" style={link}>Staff calendar</a>
      <p style={{ margin: '0.25rem 0 0', opacity: 0.8 }}>
        {status === 'published' ? 'Save first — the public calendar shows the last saved version.' : 'Drafts aren’t on the public calendar. Set Status to Published and save to show it.'}
      </p>
    </div>
  )
}
