import { EmbedFacade } from '@/components/EmbedFacade'
import { vimeoEmbed, youtubeEmbed } from '@/lib/blocks/embeds'
import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'

export function VideoBlock({ provider, url, title, width }: { provider: 'youtube' | 'vimeo'; url?: string; title?: string; width?: Width }) {
  const src = url ? (provider === 'youtube' ? youtubeEmbed(url) : vimeoEmbed(url)) : null
  if (!src) return null
  const label = title || 'Play video'
  return <Block width={width} className="blk-video"><EmbedFacade src={`${src}${src.includes('?') ? '&' : '?'}autoplay=1`} title={label} label={label} /></Block>
}
