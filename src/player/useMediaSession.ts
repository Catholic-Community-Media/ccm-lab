'use client'
import { useEffect, type RefObject } from 'react'
import { mediaText } from './display'
import type { PlayerState } from './state'

type Handlers = { resume(): void; pause(): void; stop(): void; seekBy(delta: number): void; seekTo(sec: number): void }

export function useMediaSession(state: PlayerState, handlers: Handlers, audioRef: RefObject<HTMLAudioElement | null>, live: { program?: string; marketName?: string; artist?: string; artwork?: string } = {}) {
  const isEpisode = state.source?.kind === 'episode'

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    if (!state.source) {
      // Stopped: clear the lock-screen / notification entry.
      navigator.mediaSession.metadata = null
      navigator.mediaSession.playbackState = 'none'
      return
    }
    const src = state.source
    navigator.mediaSession.metadata = new MediaMetadata({
      ...mediaText(src, live.program ? { title: live.program } : null, live.marketName),
      ...(src.kind === 'live' && live.artist ? { artist: live.artist } : {}),
      album: 'Catholic Community Media',
      artwork: [{ src: (src.kind === 'episode' && src.artwork) || (src.kind === 'live' && live.artwork) || '/icons/ccr-logo-blue-bg-512x512.png', sizes: '512x512' }],
    })
    navigator.mediaSession.playbackState = state.status === 'playing' || state.status === 'loading' || state.status === 'reconnecting' ? 'playing' : 'paused'
  }, [state.source, state.status, live.program, live.marketName, live.artist, live.artwork])

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    ms.setActionHandler('play', handlers.resume)
    ms.setActionHandler('pause', handlers.pause)
    ms.setActionHandler('stop', handlers.stop)
    return () => {
      ms.setActionHandler('play', null)
      ms.setActionHandler('pause', null)
      ms.setActionHandler('stop', null)
    }
  }, [handlers.resume, handlers.pause, handlers.stop])

  // Seek actions and the lock-screen scrubber exist only for on-demand episodes.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !isEpisode) return
    const ms = navigator.mediaSession
    const { seekBy, seekTo } = handlers
    // Unsupported actions throw a TypeError; that must never unmount the player.
    const setAction = (action: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
      try { ms.setActionHandler(action, fn) } catch {}
    }
    setAction('seekbackward', () => seekBy(-15))
    setAction('seekforward', () => seekBy(30))
    setAction('seekto', (d) => { if (typeof d.seekTime === 'number') seekTo(d.seekTime) })
    const a = audioRef.current
    const update = () => {
      if (!a || !('setPositionState' in ms)) return
      if (!Number.isFinite(a.duration) || a.duration <= 0 || !Number.isFinite(a.currentTime)) return
      try {
        ms.setPositionState({ duration: a.duration, position: Math.min(a.currentTime, a.duration), playbackRate: 1 })
      } catch {}
    }
    a?.addEventListener('timeupdate', update)
    return () => {
      a?.removeEventListener('timeupdate', update)
      setAction('seekbackward', null)
      setAction('seekforward', null)
      setAction('seekto', null)
      try { if ('setPositionState' in ms) ms.setPositionState() } catch {}
    }
  }, [isEpisode, handlers.seekBy, handlers.seekTo, audioRef])
}
