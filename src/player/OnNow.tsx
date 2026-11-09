'use client'
import { formatChicagoTime } from '@/lib/schedule/chicago'
import { useOnNow } from '@/lib/schedule/useOnNow'

export function OnNow({ market }: { market: 'br' | 'nola' }) {
  const { current } = useOnNow(market)
  if (!current) return null
  return (
    <span className="player__onnow" data-testid="on-now">
      {current.title} · until {formatChicagoTime(current.end)}
    </span>
  )
}
