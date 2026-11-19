import 'server-only'
import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { normalizeMarkets, normalizeMusic, type Market, type Station } from './markets'

const getRaw = cache(async () => (await getPayload({ config })).findGlobal({ slug: 'markets', depth: 1 }))

export const getMarkets = cache(async (): Promise<Market[]> => normalizeMarkets(await getRaw()))

/** The music stream (overflowFM) as a player station, or null when it's switched off. */
export const getMusicStation = cache(async (): Promise<Station | null> => {
  const raw = await getRaw()
  return normalizeMusic(raw, normalizeMarkets(raw)[0]?.backupPlayerUrl ?? '')
})
