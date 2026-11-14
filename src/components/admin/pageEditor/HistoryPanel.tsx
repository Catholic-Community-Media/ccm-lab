'use client'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { validateLayout, type PageLayout } from '@/lib/blocks/layout'

type Version = { id: number | string; updatedAt: string; version?: { _status?: string; layout?: unknown } }

const fmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Chicago' })
export const formatVersionTime = (iso: string) => fmt.format(new Date(iso))

/**
 * Rendered by PageEditor (not inside Puck's header, which remounts its overrides on every render),
 * and portaled to <body> with the .pe-dialog tokens so it reads in Payload's dark admin theme.
 */
export function HistoryPanel({ pageId, onClose, onRestore }: { pageId: number; onClose: () => void; onRestore: (layout: PageLayout, when: string) => void }) {
  const [versions, setVersions] = useState<Version[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
    fetch(`/api/pages/versions?where[parent][equals]=${pageId}&sort=-updatedAt&limit=20&depth=0`, { credentials: 'include' })
      .then(async (r) => { if (!r.ok) throw new Error('Couldn’t load the history'); return (await r.json()) as { docs: Version[] } })
      .then((b) => setVersions(b.docs))
      .catch((e) => setError(e instanceof Error ? e.message : 'Couldn’t load the history'))
  }, [pageId])
  return createPortal(
    <dialog ref={ref} className="pe-dialog" aria-label="History" onClose={onClose}>
      <h2>History</h2>
      {error ? <p role="alert" className="pe-msg pe-msg--error">{error}</p> : null}
      {!versions && !error ? <p>Loading…</p> : null}
      {versions && versions.length === 0 ? <p>No earlier versions yet.</p> : null}
      <ul className="pe-history">
        {versions?.map((v) => {
          const when = formatVersionTime(v.updatedAt)
          const valid = v.version?.layout ? validateLayout(v.version.layout) : null
          return (
            <li key={v.id}>
              <span>{v.version?._status === 'published' ? 'Published' : 'Draft'} · {when}</span>
              {valid?.ok ? <button type="button" className="pe-btn" onClick={() => onRestore(valid.layout, when)}>Restore</button> : <em>No module content in this version</em>}
            </li>
          )
        })}
      </ul>
      <button type="button" className="pe-btn" onClick={() => ref.current?.close()}>Close</button>
    </dialog>,
    document.body,
  )
}
