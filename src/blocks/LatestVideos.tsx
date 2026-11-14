import { EmbedFacade } from '@/components/EmbedFacade'
import { youtubePlaylistId } from '@/lib/blocks/embeds'
import type { Width } from '@/lib/blocks/schema'
import type { FeedVideo } from '@/lib/blocks/youtubeFeed'
import { blockWarning } from '@/lib/blocks/warnings'
import { Block } from './Block'
import { Warning } from './Warning'

const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' })

export function LatestVideosBlock({ url, count = 3, title, videos, width, editing }: { url?: string; count?: number; title?: string; videos?: FeedVideo[]; width?: Width; editing?: boolean }) {
  const listId = url ? youtubePlaylistId(url) : null
  if (!listId) return editing ? <Block width={width}><Warning text={blockWarning('LatestVideos', { url })!} /></Block> : null
  const shown = (videos ?? []).slice(0, count)
  if (shown.length === 0) return editing ? <Block width={width}><p className="blk-placeholder">The newest videos from this playlist appear here.</p></Block> : null
  return (
    <Block width={width} className="blk-videos">
      {title ? <h2>{title}</h2> : null}
      <ul className="blk-videos__grid">
        {shown.map((v) => (
          <li key={v.videoId} className="blk-videos__card">
            <EmbedFacade src={`https://www.youtube-nocookie.com/embed/${v.videoId}?autoplay=1`} title={v.title} label={v.title} poster={v.thumbnail || undefined} />
            <p className="blk-videos__title">{v.title}</p>
            <p className="blk-videos__date"><time dateTime={v.publishedAt}>{fmt.format(new Date(v.publishedAt))}</time></p>
          </li>
        ))}
      </ul>
      <p className="blk-videos__more"><a href={`https://www.youtube.com/playlist?list=${listId}`} target="_blank" rel="noopener noreferrer">More on YouTube →</a></p>
    </Block>
  )
}
