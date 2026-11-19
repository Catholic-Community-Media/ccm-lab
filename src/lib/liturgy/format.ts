import type { LitColor, LitDay } from './types'

/** The parts of a romcal 3 LiturgicalDay we use. */
export type RomcalItem = { name: string; rank: string; colors: string[]; seasons: string[]; isOptional: boolean }

const RANK_ORDER = ['SOLEMNITY', 'SUNDAY', 'FEAST', 'MEMORIAL', 'WEEKDAY', 'OPTIONAL_MEMORIAL']
const RANK_LABEL: Record<string, string> = { SOLEMNITY: 'Solemnity', FEAST: 'Feast', MEMORIAL: 'Memorial', OPTIONAL_MEMORIAL: 'Optional memorial' }
const SEASON_LABEL: Record<string, string> = { ADVENT: 'Advent', CHRISTMAS_TIME: 'Christmas Time', LENT: 'Lent', PASCHAL_TRIDUUM: 'Paschal Triduum', EASTER_TIME: 'Easter Time', ORDINARY_TIME: 'Ordinary Time' }
const COLOR: Record<string, LitColor> = { ROSE: 'rose', RED: 'red', GREEN: 'green', WHITE: 'white', GOLD: 'white' }

export const litColor = (c: string | undefined): LitColor => (c && COLOR[c]) || 'violet' // PURPLE, BLACK (rendered violet) or missing
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)
const rankIdx = (r: string) => { const i = RANK_ORDER.indexOf(r); return i < 0 ? RANK_ORDER.length : i }

/** romcal's items for one date → the day we show. The highest rank wins (romcal's order breaks ties). */
export function toLitDay(ymd: string, items: RomcalItem[]): LitDay {
  const sorted = items.map((it, i) => ({ it, i })).sort((a, b) => rankIdx(a.it.rank) - rankIdx(b.it.rank) || a.i - b.i).map((x) => x.it)
  const p = sorted.find((x) => !x.isOptional) ?? sorted[0]
  const season = p.seasons.at(-1) ?? ''
  return {
    date: ymd, name: cap(p.name), rank: p.rank, rankLabel: RANK_LABEL[p.rank] ?? '',
    season, seasonLabel: SEASON_LABEL[season] ?? '', color: litColor(p.colors[0]),
    optional: items.filter((x) => x !== p && x.isOptional).map((x) => ({ name: cap(x.name) })),
  }
}
