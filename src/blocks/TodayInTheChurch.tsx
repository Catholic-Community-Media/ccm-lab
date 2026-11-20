import { TodayCard } from '@/components/liturgy/TodayCard'
import type { DayInfo } from '@/lib/liturgy/types'
import { Block } from './Block'

/** Puck module: the editor shows a placeholder; the live page gets today through hydrateLayout. */
export function TodayInTheChurchBlock({ heading, today, editing }: { heading?: string; today?: DayInfo | null; editing?: boolean }) {
  if (editing) return <Block width="normal"><p className="blk-placeholder">Today in the Church (the day’s celebration, readings and reflection) appears here on the live page.</p></Block>
  return <Block width="normal"><TodayCard day={today ?? null} heading={heading || 'Today in the Church'} /></Block>
}
