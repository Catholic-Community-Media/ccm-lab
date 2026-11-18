'use client'
import { useRef } from 'react'
import { zeffyEmbed } from '@/lib/blocks/embeds'
import { ZeffyEmbed } from '@/components/ZeffyEmbed'
import type { Width } from '@/lib/blocks/schema'
import { blockWarning } from '@/lib/blocks/warnings'
import { Block } from './Block'
import { Warning } from './Warning'

/** A Zeffy form — donation, or ticketing for the clubs' memberships (its link or pasted embed code): a gold button opening the form in a dialog, or the form on the page. */
export function DonateBlock({ formUrl = '', mode = 'button', label = 'Give now', width, editing }: { formUrl?: string; mode?: 'button' | 'embed'; label?: string; width?: Width; editing?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const src = zeffyEmbed(formUrl)
  if (!src) return editing ? <Block width={width}><Warning text={blockWarning('Donate', { formUrl })!} /></Block> : null
  if (mode === 'embed') {
    // Zeffy's script sizes the form to fit.
    return <Block width={width} className="blk-donate"><ZeffyEmbed path={new URL(src).pathname} /></Block>
  }
  return (
    <Block width={width} className="blk-donate">
      <button type="button" className="btn btn--give" onClick={() => dialog.current?.showModal()}>{label}</button>
      <dialog ref={dialog} className="blk-donate__dialog" aria-label="Donation form" onClick={(e) => { if (e.target === dialog.current) dialog.current?.close() }}>
        <button type="button" className="blk-donate__close" onClick={() => dialog.current?.close()} aria-label="Close">✕</button>
        <iframe src={src} title="Donation form" allow="payment" />
      </dialog>
    </Block>
  )
}
