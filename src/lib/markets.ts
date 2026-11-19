export type MarketKey = 'br' | 'nola'
export const DEFAULT_MARKET: MarketKey = 'br'

export type Market = {
  key: MarketKey
  name: string
  frequencies: string[]
  streamUrl: string
  metadataUrl?: string
  backupPlayerUrl: string
  pledgePhone?: string
}

type RawItem = {
  key?: string | null
  name?: string | null
  frequencies?: Array<{ label?: string | null }> | null
  streamUrl?: string | null
  metadataUrl?: string | null
  backupPlayerUrl?: string | null
  pledgePhone?: string | null
}

// A custom `validate` replaces Payload's default array validator, so row bounds are re-checked here.
export function validateMarketItems(items: unknown, opts: { minRows?: number; maxRows?: number } = {}): true | string {
  const n = Array.isArray(items) ? items.length : 0
  if (opts.minRows !== undefined && n < opts.minRows) return `At least ${opts.minRows} market${opts.minRows === 1 ? ' is' : 's are'} required.`
  if (opts.maxRows !== undefined && n > opts.maxRows) return `No more than ${opts.maxRows} markets are allowed.`
  return validateUniqueMarketKeys(items)
}

export function validateUniqueMarketKeys(items: unknown): true | string {
  const keys = (Array.isArray(items) ? items : []).map((i) => (i as { key?: string | null } | null)?.key).filter(Boolean)
  return new Set(keys).size === keys.length ? true : 'Each market may appear only once (duplicate key).'
}

const isKey = (k: unknown): k is MarketKey => k === 'br' || k === 'nola'

export function normalizeMarkets(raw: unknown): Market[] {
  const items = (raw as { items?: RawItem[] | null } | null)?.items ?? []
  return items.flatMap((i) => {
    if (!isKey(i.key) || !i.name || !i.streamUrl || !i.backupPlayerUrl) return []
    return [
      {
        key: i.key,
        name: i.name,
        frequencies: (i.frequencies ?? []).map((f) => f.label ?? '').filter(Boolean),
        streamUrl: i.streamUrl,
        metadataUrl: i.metadataUrl || undefined,
        backupPlayerUrl: i.backupPlayerUrl,
        pledgePhone: i.pledgePhone || undefined,
      },
    ]
  })
}

export function pickMarket(markets: Market[], key: string | null | undefined): Market | undefined {
  return markets.find((m) => m.key === key) ?? markets.find((m) => m.key === DEFAULT_MARKET) ?? markets[0]
}

/** Anything the player can play live: the radio markets plus the music stream (overflowFM), which has no schedule. */
export type StationKey = MarketKey | 'overflow'
export type Station = { key: StationKey; kind: 'radio' | 'music'; name: string; streamUrl: string; backupPlayerUrl: string; tagline?: string; artwork?: string }
export const isStationKey = (k: unknown): k is StationKey => k === 'br' || k === 'nola' || k === 'overflow'

type RawMusic = { enabled?: boolean | null; name?: string | null; tagline?: string | null; streamUrl?: string | null; artwork?: { url?: string | null; sizes?: { thumb?: { url?: string | null } } } | number | null }

/** The Radio markets global's Music stream group → a station, or null when switched off or incomplete. */
export function normalizeMusic(raw: unknown, backupPlayerUrl: string): Station | null {
  const m = (raw as { music?: RawMusic | null } | null)?.music
  if (!m?.enabled || !m.name || !m.streamUrl) return null
  const art = m.artwork && typeof m.artwork === 'object' ? m.artwork.sizes?.thumb?.url || m.artwork.url || undefined : undefined
  return { key: 'overflow', kind: 'music', name: m.name, tagline: m.tagline || undefined, streamUrl: m.streamUrl, backupPlayerUrl, artwork: art }
}

export const marketStation = (m: Market): Station => ({ key: m.key, kind: 'radio', name: m.name, streamUrl: m.streamUrl, backupPlayerUrl: m.backupPlayerUrl })
export const stationsOf = (markets: Market[], music: Station | null): Station[] => [...markets.map(marketStation), ...(music ? [music] : [])]

/** The chosen station, else the default radio market. */
export function pickStation(stations: Station[], key: string | null | undefined): Station | undefined {
  return stations.find((s) => s.key === key) ?? stations.find((s) => s.key === DEFAULT_MARKET) ?? stations[0]
}
