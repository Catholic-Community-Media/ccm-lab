import { isValidElement, type ReactNode } from 'react'
import { safeHref } from '@/lib/blocks/links'
import { blockWarning } from '@/lib/blocks/warnings'
import { Block } from './Block'
import type { MediaPick } from './fields'
import { Warning } from './Warning'

/** In the editor Puck hands contentEditable text over as an element holding the string; everywhere else it is the string. */
export function plainText(v: unknown): string {
  if (typeof v === 'string') return v
  if (isValidElement(v)) return plainText((v.props as { value?: unknown }).value)
  return ''
}

/**
 * A banner: the picture fills the module (cover), a navy veil keeps the white text readable over any picture, and the
 * title (an h2: the page name is the h1), a short line and one button sit on top. Always full width.
 */
export function HeadlineBlock({ image, title, subtitle, buttonLabel, buttonHref, height, align, editing }: {
  image?: MediaPick | null; title?: ReactNode; subtitle?: string; buttonLabel?: string; buttonHref?: string
  height?: 'short' | 'tall'; align?: 'left' | 'center'; editing?: boolean
}) {
  const hasImage = !!image?.url
  const titleText = plainText(title)
  const warning = editing ? blockWarning('Headline', { image, title: titleText, buttonLabel, buttonHref }) : null
  if (!editing && !hasImage && !titleText.trim()) return null
  const href = safeHref(buttonHref?.trim())
  const cls = `blk-headline blk-headline--${height === 'tall' ? 'tall' : 'short'} blk-headline--${align === 'center' ? 'center' : 'left'}`
  return (
    <Block width="full" className={cls}>
      {hasImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="blk-headline__img" src={image!.url} alt="" width={image!.width} height={image!.height} />
      ) : null}
      <div className="blk-headline__inner">
        {warning ? <Warning text={warning} /> : null}
        {titleText.trim() || editing ? <h2>{title}</h2> : null}
        {subtitle ? <p>{subtitle}</p> : null}
        {buttonLabel && href ? <a className="btn btn--give" href={href}>{buttonLabel}</a> : null}
      </div>
    </Block>
  )
}
