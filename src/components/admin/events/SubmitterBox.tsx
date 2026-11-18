'use client'
import { useDocumentInfo } from '@payloadcms/ui'
import { useEffect, useState } from 'react'
import { SPONSORS } from '@/lib/events/types'

type Submitter = { firstName?: string | null; lastName?: string | null; email?: string | null; phone?: string | null; sponsor?: string[] | null; submittedAt?: string | null }
const when = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', dateStyle: 'medium', timeStyle: 'short' })

/** "Submitted by …" at the top of a submitted event. Read from the API (staff can read `submitter`), not the hidden form fields. */
export function SubmitterBox() {
  const { id } = useDocumentInfo()
  const [s, setS] = useState<Submitter | null>(null)
  useEffect(() => {
    if (!id) return
    let live = true
    fetch(`/api/events/${id}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { source?: string; submitter?: Submitter } | null) => { if (live && d?.source === 'submission' && d.submitter) setS(d.submitter) })
      .catch(() => {})
    return () => { live = false }
  }, [id])
  if (!s) return null
  const name = [s.firstName, s.lastName].filter(Boolean).join(' ') || 'Someone'
  const sponsor = (s.sponsor ?? []).map((v) => SPONSORS.find((x) => x.value === v)?.label ?? v).join(', ')
  return (
    <div style={{ margin: '0 0 1.5rem', padding: '1rem', border: '2px solid #6cc7fe', borderRadius: 8 }}>
      <p style={{ margin: 0 }}>
        <strong>Submitted by</strong> {name}
        {sponsor ? ` · ${sponsor}` : ''}
        {s.phone ? ` · ${s.phone}` : ''}
        {s.email ? <> · <a href={`mailto:${s.email}`}>{s.email}</a> — reply by email</> : null}
      </p>
      {s.submittedAt ? <p style={{ margin: '0.25rem 0 0', opacity: 0.8 }}>Sent {when.format(new Date(s.submittedAt))}. It stays a draft until you publish it.</p> : null}
    </div>
  )
}
