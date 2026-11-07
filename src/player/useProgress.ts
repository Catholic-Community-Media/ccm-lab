'use client'
import { useEffect, useState } from 'react'
import { usePlayer } from './PlayerProvider'

/** Playback position of the persistent audio element; 0/0 for live. Throttled to ~4 updates/second. */
export function useProgress(): { current: number; duration: number } {
  const { audioRef, state } = usePlayer()
  const isEpisode = state.source?.kind === 'episode'
  const [progress, setProgress] = useState({ current: 0, duration: 0 })

  useEffect(() => {
    const a = audioRef.current
    if (!a || !isEpisode) {
      setProgress((p) => (p.current === 0 && p.duration === 0 ? p : { current: 0, duration: 0 }))
      return
    }
    let raf = 0
    let last = 0
    const read = () => {
      raf = 0
      last = performance.now()
      const duration = Number.isFinite(a.duration) ? a.duration : 0
      setProgress((p) => (p.current === a.currentTime && p.duration === duration ? p : { current: a.currentTime, duration }))
    }
    const schedule = () => {
      if (raf || performance.now() - last < 250) return
      raf = requestAnimationFrame(read)
    }
    const now = () => { if (raf) cancelAnimationFrame(raf); read() }
    read()
    a.addEventListener('timeupdate', schedule)
    a.addEventListener('durationchange', now)
    a.addEventListener('seeked', now)
    a.addEventListener('emptied', now)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      a.removeEventListener('timeupdate', schedule)
      a.removeEventListener('durationchange', now)
      a.removeEventListener('seeked', now)
      a.removeEventListener('emptied', now)
    }
  }, [audioRef, isEpisode, state.source])

  return progress
}
