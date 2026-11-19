import type { LitColor, LocalFeast } from './types'

export const LOCAL_RANKS = [{ label: 'Solemnity', value: 'solemnity' }, { label: 'Feast', value: 'feast' }, { label: 'Memorial', value: 'memorial' }, { label: 'Optional memorial', value: 'optional' }]
export const LOCAL_WHERE = ['Province of New Orleans', 'Archdiocese of New Orleans', 'Diocese of Baton Rouge', 'Louisiana']
const COLORS: LitColor[] = ['violet', 'rose', 'white', 'red', 'green']
export type LocalRow = { name: string; month: number; day: number; rank: string; where: string; color?: string | null; note?: string | null; active?: boolean | null }

const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
export const validMonthDay = (month: number, day: number): boolean =>
  Number.isInteger(month) && Number.isInteger(day) && month >= 1 && month <= 12 && day >= 1 && day <= MONTH_DAYS[month - 1]

/** Staff-entered local feasts on this date — shown alongside the US calendar, never in place of it. */
export function localFor(rows: LocalRow[], ymd: string): LocalFeast[] {
  const m = +ymd.slice(5, 7), d = +ymd.slice(8, 10)
  return rows.filter((r) => r.active !== false && r.month === m && r.day === d).map((r) => ({
    name: r.name, where: r.where, rankLabel: LOCAL_RANKS.find((x) => x.value === r.rank)?.label ?? '',
    color: COLORS.includes(r.color as LitColor) ? (r.color as LitColor) : null, note: r.note ?? '',
  }))
}
