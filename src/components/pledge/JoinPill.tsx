'use client'
import { useRef } from 'react'

/** "| JOIN" at the end of a club row: that club's Zeffy form in the on-page dialog (audio keeps playing). */
export function JoinPill({ club, src }: { club: string; src: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button type="button" className="pledge-join" onClick={() => dialog.current?.showModal()} aria-label={`Join ${club}`}>JOIN</button>
      <dialog ref={dialog} className="pledge-dialog" aria-label={`Join ${club}`} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close() }}>
        <button type="button" className="pledge-dialog__close" onClick={() => dialog.current?.close()} aria-label="Close">✕</button>
        <iframe src={src} title={`Join ${club}`} allow="payment" />
      </dialog>
    </>
  )
}
