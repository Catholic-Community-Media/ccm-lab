import { EmbedFacade } from '@/components/EmbedFacade'
import { vimeoEmbed, youtubeEmbed } from '@/lib/blocks/embeds'
import { blockWarning } from '@/lib/blocks/warnings'
import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'
import { Warning } from './Warning'

/** `poster`: the video's still(s), filled in by hydrateLayout on public pages and by VideoPreview in the editor. */
export function VideoBlock({ provider, url, title, width, editing, poster }: { provider: 'youtube' | 'vimeo'; url?: string; title?: string; width?: Width; editing?: boolean; poster?: string[] }) {
  const src = url ? (provider === 'youtube' ? youtubeEmbed(url) : vimeoEmbed(url)) : null
  if (!src) return editing ? <Block width={width}><Warning text={blockWarning(provider === 'youtube' ? 'YouTube' : 'Vimeo', { url })!} /></Block> : null
  const label = title || 'Play video'
  return <Block width={width} className="blk-video"><EmbedFacade key={poster?.[0] ?? ''} src={`${src}${src.includes('?') ? '&' : '?'}autoplay=1`} title={label} label={label} poster={poster} /></Block>
}
