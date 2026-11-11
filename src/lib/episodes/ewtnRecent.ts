import type { ShowSummary } from './types'

/** Keep at most 3 items with a string title and a YYYY-MM-DD date (bad data must not crash the date formatter). */
export function cleanEwtnRecent(raw: unknown): ShowSummary['ewtnRecent'] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((e): e is { title: string; date: string } => !!e && typeof e.title === 'string' && typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && !Number.isNaN(Date.parse(`${e.date}T12:00:00Z`)))
    .slice(0, 3)
}
