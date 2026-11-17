import { mapsEmbed } from '@/lib/blocks/embeds'
import type { Width } from '@/lib/blocks/schema'
import { blockWarning } from '@/lib/blocks/warnings'
import { Block } from './Block'
import { Warning } from './Warning'

export function GoogleMapBlock({ place, title, height = 360, width, editing }: { place?: string; title?: string; height?: number; width?: Width; editing?: boolean }) {
  const src = place ? mapsEmbed(place) : null
  if (!src) return editing ? <Block width={width}><Warning text={blockWarning('GoogleMap', { place })!} /></Block> : null
  return (
    <Block width={width} className="blk-map">
      <iframe src={src} title={title || `Map: ${place}`} height={height} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
    </Block>
  )
}
