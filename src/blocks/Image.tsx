import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'
import type { MediaPick } from './fields'

export function ImageBlock({ image, caption, width }: { image?: MediaPick | null; caption?: string; width?: Width }) {
  if (!image?.url) return null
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
