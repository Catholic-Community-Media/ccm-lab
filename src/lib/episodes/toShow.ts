import { toPlaylistId } from '@/lib/blocks/embeds'
import { cleanEwtnRecent } from './ewtnRecent'
import type { NetworkSummary, ShowSummary } from './types'

export function toNetwork(n: any): NetworkSummary | undefined {
  if (!n || typeof n !== 'object' || !n.name || !n.slug) return undefined
  return { name: n.name, slug: n.slug, attributionName: n.attributionName || undefined, website: n.website || undefined }
}

/** Payload show doc → ShowSummary (no server-only imports, so unit tests can load it). */
export function toShow(d: any): ShowSummary {
  return {
    id: d.id, name: d.name, slug: d.slug, producedBy: d.producedBy ?? 'ccm', network: toNetwork(d.network), onDemandSource: d.onDemandSource,
    description: d.description || undefined, hosts: d.hosts || undefined,
    artworkUrl: (typeof d.artwork === 'object' && d.artwork?.url) || d.artworkUrl || undefined,
    externalUrl: d.externalUrl || undefined, lightcastVodId: d.lightcastVodId || undefined,
    callIn: d.callIn || undefined, ewtnSlug: d.ewtnSlug || undefined, youtubePlaylistId: toPlaylistId(d.youtubePlaylistId) ?? undefined,
    ewtnRecent: cleanEwtnRecent(d.ewtnRecent),
    artworkShape: d.artworkShape === 'wide' ? 'wide' : 'square',
    pageStyle: d.pageStyle === 'local' ? 'local' : 'standard',
    heroBannerUrl: (typeof d.heroBanner === 'object' && d.heroBanner?.url) || undefined,
    heroPlayer: d.heroPlayer === 'youtube' || d.heroPlayer === 'lightcast' ? d.heroPlayer : 'none',
    mysteries: (d.mysteries ?? []).map((m: any) => ({ set: m.set, lightcastItemId: m.lightcastItemId, audioUrl: m.audioUrl || undefined })),
  }
}
