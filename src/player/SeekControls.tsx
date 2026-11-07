'use client'
import { usePlayer } from './PlayerProvider'
import { useProgress } from './useProgress'

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

export function SeekControls({ className }: { className?: string }) {
  const { state, seekBy, seekTo } = usePlayer()
  const { current, duration } = useProgress()
  if (state.source?.kind !== 'episode') return null
  const max = Math.floor(duration)
  const value = Math.min(Math.floor(current), max)
  return (
    <div className={`seek ${className ?? ''}`.trim()}>
      <button type="button" className="seek__skip" onClick={() => seekBy(-15)} aria-label="Back 15 seconds">
        <span aria-hidden="true">−15</span>
      </button>
      <span className="seek__time" aria-hidden="true">{formatTime(current)}</span>
      <input
        type="range"
        className="seek__range"
        aria-label="Seek"
        aria-valuetext={`${formatTime(current)} of ${formatTime(duration)}`}
        min={0}
        max={max}
        step={1}
        value={value}
        disabled={max <= 0}
        onChange={(e) => seekTo(Number(e.target.value))}
      />
      <span className="seek__time" aria-hidden="true">{formatTime(duration)}</span>
      <button type="button" className="seek__skip" onClick={() => seekBy(30)} aria-label="Forward 30 seconds">
        <span aria-hidden="true">+30</span>
      </button>
    </div>
  )
}
