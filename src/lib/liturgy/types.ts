export const LITURGY_TAG = 'liturgy'
export type LitColor = 'violet' | 'rose' | 'white' | 'red' | 'green'
/** One day of the US General Roman Calendar (romcal). */
export type LitDay = { date: string; name: string; rank: string; rankLabel: string; season: string; seasonLabel: string; color: LitColor; optional: { name: string }[] }
export type ReadingLine = { label: string; citation: string }
/** One Mass's readings (label only on days with several Masses, e.g. "Vigil Mass"). */
export type ReadingSet = { label: string | null; lines: ReadingLine[] }
export type LocalFeast = { name: string; where: string; rankLabel: string; color: LitColor | null; note: string }
/** Everything the tile, /today and the day panel show for one date. */
export type DayInfo = LitDay & { readings: ReadingSet[]; readingsUrl: string; local: LocalFeast[]; reflection: string | null }
