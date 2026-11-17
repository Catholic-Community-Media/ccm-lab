'use client'
import { useGetPuck } from '@puckeditor/core'
import { useLayoutEffect } from 'react'
import type { PageLayout } from '@/lib/blocks/layout'
import type { EditorTarget } from './editorApi'

export type SaveMessage = { kind: 'ok' | 'error'; text: string }

type Props = {
  target: EditorTarget
  state?: string | null
  viewHref: string | null
  published: boolean
  busy: boolean
  stale: boolean
  message: SaveMessage | null
  /** Plain-text status line: Unsaved changes / Saving… / Draft saved 10 s ago / Restored … */
  status: string | null
  /** Filled with Puck's getter so History can restore a version (outside the Puck tree). */
  puckRef: { current: (() => ReturnType<ReturnType<typeof useGetPuck>>) | null }
  onHistory: () => void
  onSave: (layout: PageLayout, publish: boolean) => void
}

/** Stateless: Puck may remount header overrides on any render, so all save state lives in PageEditor. */
export function EditorActions({ target, state, viewHref, published, busy, stale, message, status, puckRef, onHistory, onSave }: Props) {
  const getPuck = useGetPuck()
  useLayoutEffect(() => {
    puckRef.current = getPuck
  }, [puckRef, getPuck])
  const save = (publish: boolean) => onSave(getPuck().appState.data as PageLayout, publish)
  return (
    <div className="pe-actions">
      {/* A full page load on purpose: leaving the editor drops Puck and its state entirely. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className="pe-btn" href="/admin/site">Back to Site</a>
      {viewHref ? <a className="pe-btn" href={viewHref} target="_blank" rel="noopener noreferrer">View page</a> : null}
      {target.kind === 'page' && state === 'off' ? <span className="pe-note">This page is Off: it won’t show on the site until you set it to In menu or Hidden on the board.</span> : null}
      {message?.kind === 'error' ? <span role="alert" className="pe-msg pe-msg--error">{message.text}</span> : status ? <span role="status" className="pe-status">{status}</span> : null}
      {target.kind === 'page' ? <button type="button" className="pe-btn" onClick={onHistory}>History</button> : null}
      {stale ? <button type="button" className="pe-btn pe-btn--primary" onClick={() => window.location.reload()}>Reload</button> : (
        <>
          {target.kind === 'page' ? <button type="button" className="pe-btn" disabled={busy} onClick={() => save(false)}>Save draft</button> : null}
          <button type="button" className="pe-btn pe-btn--primary" disabled={busy} onClick={() => save(true)}>{target.kind === 'page' && !published ? 'Publish' : 'Publish changes'}</button>
        </>
      )}
    </div>
  )
}
