import type { ShowSummary } from '@/lib/episodes/types'
import { heroPlayerEmbed } from './heroPlayer'
import { attributionLine } from './network'

/** What the page editor shows above a show page's modules: the header as set in the show's settings, and where to change it. */
export type ShowHeaderPreview = {
  style: 'local' | 'standard'; kicker: string; title: string; hosts: string | null; description: string | null
  banner: string | null; player: string | null; warning: string | null; editHref: string
}

const PLAYER = { youtube: { label: 'YouTube playlist', id: 'YouTube playlist ID' }, lightcast: { label: 'Lightcast', id: 'Lightcast VOD ID' } } as const

export function showHeaderPreview(s: ShowSummary): ShowHeaderPreview {
  const local = s.pageStyle === 'local'
  const chosen = local && s.heroPlayer !== 'none' ? PLAYER[s.heroPlayer] : null
  const plays = chosen ? heroPlayerEmbed(s) !== null : false
  return {
    style: local ? 'local' : 'standard',
    kicker: attributionLine(s) ?? (local ? 'Local program' : 'Show'),
    title: s.name,
    hosts: s.hosts || null,
    description: s.description || null,
    banner: local ? (s.heroBannerUrl ?? s.artworkUrl ?? null) : null,
    player: chosen && plays ? chosen.label : null,
    warning: chosen && !plays ? `Hero player is ${chosen.label}, but the ${chosen.id} is empty.` : null,
    editHref: `/admin/collections/shows/${s.id}`,
  }
}
