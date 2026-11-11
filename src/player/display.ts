import { formatChicagoTime } from '@/lib/schedule/chicago'
import type { Source } from './state'

type Program = { title: string; end: number }

export const LIVE_FALLBACK_TITLE = 'Live radio'

/** Line 1 for live radio: the program on air now, or a generic label when unknown. */
export const liveTitle = (current?: Pick<Program, 'title'> | null) => current?.title || LIVE_FALLBACK_TITLE

/** Line 2 for live radio, or null when no program is known. */
export const liveSubline = (current?: Program | null) =>
  current ? `Live · until ${formatChicagoTime(current.end)}` : null

/** Title shown by the bar / sheet: episodes keep their own title, live shows the current program. */
export const displayTitle = (source: Source | null | undefined, current?: Pick<Program, 'title'> | null) =>
  source && source.kind !== 'live' ? source.title : liveTitle(current)

/** Lock-screen text. Live carries the market in the artist line since lock screens have no selector. */
export function mediaText(source: Source, current: Pick<Program, 'title'> | null | undefined, marketName?: string) {
  if (source.kind === 'live') {
    return {
      title: liveTitle(current),
      artist: marketName ? `Catholic Community Radio · ${marketName}` : 'Catholic Community Radio',
    }
  }
  return { title: source.title, artist: source.showName ?? 'Catholic Community Radio' }
}
