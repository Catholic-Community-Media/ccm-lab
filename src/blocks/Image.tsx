import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'
import type { MediaPick } from './fields'
import { Warning } from './Warning'
import { blockWarning } from '@/lib/blocks/warnings'

export function ImageBlock({ image, caption, width, editing }: { image?: MediaPick | null; caption?: string; width?: Width; editing?: boolean }) {
  if (!image?.url) return editing ? <Block width={width}><Warning text={blockWarning('Image', { image })!} /></Block> : null
  return (
    <Block width={width} className="blk-image">
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.url} alt={image.alt} width={image.width} height={image.height} loading="lazy" />
        {caption ? <figcaption>{caption}</figcaption> : null}
      </figure>
    </Block>
  )
}
