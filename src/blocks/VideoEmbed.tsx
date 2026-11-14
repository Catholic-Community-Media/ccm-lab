import { EmbedFacade } from '@/components/EmbedFacade'
import { vimeoEmbed, youtubeEmbed } from '@/lib/blocks/embeds'
import { blockWarning } from '@/lib/blocks/warnings'
import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'
import { Warning } from './Warning'

export function VideoBlock({ provider, url, title, width, editing }: { provider: 'youtube' | 'vimeo'; url?: string; title?: string; width?: Width; editing?: boolean }) {
  const src = url ? (provider === 'youtube' ? youtubeEmbed(url) : vimeoEmbed(url)) : null
  if (!src) return editing ? <Block width={width}><Warning text={blockWarning(provider === 'youtube' ? 'YouTube' : 'Vimeo', { url })!} /></Block> : null
  const label = title || 'Play video'
  return <Block width={width} className="blk-video"><EmbedFacade src={`${src}${src.includes('?') ? '&' : '?'}autoplay=1`} title={label} label={label} /></Block>
}
