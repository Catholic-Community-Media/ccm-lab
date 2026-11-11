'use client'
import { useOnNow } from '@/lib/schedule/useOnNow'
import { liveSubline } from './display'

export function OnNow({ market }: { market: 'br' | 'nola' }) {
  const { current } = useOnNow(market)
  return (
    <span className="player__onnow" data-testid="on-now" aria-live="polite">
      {liveSubline(current)}
    </span>
  )
}
