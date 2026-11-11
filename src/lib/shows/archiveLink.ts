import type { ShowSummary } from '@/lib/episodes/types'
import { networkShortName } from './network'
import { ewtnShowUrl } from './ewtnShowPage'

export function archiveLink(show: ShowSummary): { href: string; label: string } | undefined {
  if (show.ewtnSlug && (show.network ?? 'ewtn') === 'ewtn') return { href: ewtnShowUrl(show.ewtnSlug), label: 'Episodes & more from EWTN →' }
  if (show.onDemandSource === 'podbean' && show.externalUrl) return { href: show.externalUrl, label: 'Full archive on Podbean →' }
  if (show.onDemandSource === 'youtube' && show.youtubePlaylistId) return { href: `https://www.youtube.com/playlist?list=${encodeURIComponent(show.youtubePlaylistId)}`, label: 'More on YouTube →' }
  if (show.kind === 'national' && show.externalUrl) return { href: show.externalUrl, label: networkShortName(show) ? `More from ${networkShortName(show)} →` : 'More about this program →' }
  return undefined
}
