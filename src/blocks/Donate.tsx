'use client'
import { useRef } from 'react'
import { zeffyEmbed, zeffyFormPath } from '@/lib/blocks/embeds'
import { ZeffyEmbed } from '@/components/ZeffyEmbed'
import type { Width } from '@/lib/blocks/schema'
import { blockWarning } from '@/lib/blocks/warnings'
import { Block } from './Block'
import { Warning } from './Warning'

/** Zeffy donation form: a gold button opening the form in a dialog, or the form embedded in the page. */
export function DonateBlock({ formUrl = '', mode = 'button', label = 'Give now', height = 900, width, editing }: { formUrl?: string; mode?: 'button' | 'embed'; label?: string; height?: number; width?: Width; editing?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const src = zeffyEmbed(formUrl)
  if (!src) return editing ? <Block width={width}><Warning text={blockWarning('Donate', { formUrl })!} /></Block> : null
  if (mode === 'embed') {
    // Zeffy's script sizes the form itself; `height` only matters for the button's dialog now.
    const path = zeffyFormPath(formUrl)
    return <Block width={width} className="blk-donate">{path ? <ZeffyEmbed path={path} /> : <iframe src={src} title="Donation form" height={height} allow="payment" loading="lazy" />}</Block>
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
