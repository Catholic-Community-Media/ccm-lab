'use client'
import { formatChicagoTime } from '@/lib/schedule/chicago'
import { useOnNow } from '@/lib/schedule/useOnNow'

export function OnNow({ market }: { market: 'br' | 'nola' }) {
  const { current } = useOnNow(market)
  return (
    <span className="player__onnow" data-testid="on-now" aria-live="polite">
      {current ? `${current.title} · until ${formatChicagoTime(current.end)}` : null}
    </span>
  )
}
