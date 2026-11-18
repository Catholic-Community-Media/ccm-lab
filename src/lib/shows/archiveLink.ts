import type { ShowSummary } from '@/lib/episodes/types'
import { isEwtnShow } from './network'
import { ewtnShowUrl } from './ewtnShowPage'

export function archiveLink(show: ShowSummary): { href: string; label: string } | undefined {
  if (show.ewtnSlug && isEwtnShow(show)) return { href: ewtnShowUrl(show.ewtnSlug), label: 'Episodes & more from EWTN →' }
  if (show.onDemandSource === 'podbean' && show.externalUrl) return { href: show.externalUrl, label: 'Full archive on Podbean →' }
  if (show.onDemandSource === 'youtube' && show.youtubePlaylistId) return { href: `https://www.youtube.com/playlist?list=${encodeURIComponent(show.youtubePlaylistId)}`, label: 'More on YouTube →' }
  if (show.producedBy !== 'ccm') {
    const href = show.externalUrl || show.network?.website
    if (href) {
      if (show.network?.name) return { href, label: `More from ${show.network.name} →` }
      if (isEwtnShow(show)) return { href, label: 'More from EWTN →' }
    }
  }
  return undefined
}
