import { mapsEmbed } from '@/lib/blocks/embeds'
import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'

export function GoogleMapBlock({ place, title, height = 360, width }: { place?: string; title?: string; height?: number; width?: Width }) {
  const src = place ? mapsEmbed(place) : null
  if (!src) return null
  return (
    <Block width={width} className="blk-map">
      <iframe src={src} title={title || `Map: ${place}`} height={height} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
    </Block>
  )
}
