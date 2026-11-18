'use client'
import { useRef } from 'react'
import type { RegisterAction } from '@/lib/events/register'
import { COPY } from '@/lib/events/types'

/** Register / tickets. RSVP forms are rendered by the page (server) and passed in as children. */
export function RegisterBox({ register, children }: { register: RegisterAction; children?: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  if (register.kind === 'form') return <div className="evreg evreg--form">{children}</div>
  if (register.kind === 'zeffy') {
    return (
      <div className="evreg">
        <button type="button" className="btn btn--give" onClick={() => dialog.current?.showModal()}>Get tickets</button>
        <dialog ref={dialog} className="blk-donate__dialog" aria-label="Tickets" onClick={(e) => { if (e.target === dialog.current) dialog.current?.close() }}>
          <button type="button" className="blk-donate__close" onClick={() => dialog.current?.close()} aria-label="Close">✕</button>
          <iframe src={register.embed} title="Tickets" allow="payment" />
        </dialog>
      </div>
    )
  }
  return (
    <div className="evreg">
      <a className="btn btn--brand" href={register.url} target="_blank" rel="noopener noreferrer">Register / more info</a>
      <p className="evreg__note">{COPY.disclaimer}</p>
    </div>
  )
}
