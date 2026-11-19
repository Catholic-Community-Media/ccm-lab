'use client'
import { useOnNow } from '@/lib/schedule/useOnNow'
import type { Station } from '@/lib/markets'
import { liveSubline } from './display'

/** Line 2 for live: the program's end time on a radio market; the music stream's line (it has no schedule). */
export function OnNow({ market, station }: { market: 'br' | 'nola'; station?: Station }) {
  const { current } = useOnNow(station?.kind === 'music' ? undefined : market)
  return (
    <span className="player__onnow" data-testid="on-now" aria-live="polite">
      {station?.kind === 'music' ? station.tagline ?? null : liveSubline(current)}
    </span>
  )
}
