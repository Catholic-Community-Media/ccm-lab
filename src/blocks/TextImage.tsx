import type { ReactNode } from 'react'
import type { Width } from '@/lib/blocks/schema'
import { blockWarning } from '@/lib/blocks/warnings'
import { Block } from './Block'
import type { MediaPick } from './fields'
import { Warning } from './Warning'

export type ImageSide = 'left' | 'right'
export type ImageSize = 'small' | 'medium'

/**
 * Rich text with an image floated to one side (a third or half of the module's width); the text wraps around it on wider
 * screens, and on phones the image sits above the text at full width. `text` is Puck's rendered rich text: null when the
 * stored HTML is empty (the sanitizer stores empty rich text as '').
 */
export function TextImageBlock({ text, image, caption, side, imageSize, width, editing }: {
  text?: ReactNode; image?: MediaPick | null; caption?: string; side?: ImageSide; imageSize?: ImageSize; width?: Width; editing?: boolean
}) {
  const hasImage = !!image?.url
  const hasText = text != null && text !== '' && text !== false
  if (!editing && !hasImage && !hasText) return null
  const cls = `blk-text blk-textimage blk-textimage--${side === 'left' ? 'left' : 'right'} blk-textimage--${imageSize === 'medium' ? 'medium' : 'small'}`
  return (
    <Block width={width} className={cls}>
      {hasImage ? (
        <figure className="blk-textimage__figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image!.url} alt={image!.alt} width={image!.width} height={image!.height} loading="lazy" />
          {caption ? <figcaption>{caption}</figcaption> : null}
        </figure>
      ) : editing ? (
        <div className="blk-textimage__figure"><Warning text={blockWarning('TextImage', { image })!} /></div>
      ) : null}
      {text}
    </Block>
  )
}
