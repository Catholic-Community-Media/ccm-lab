'use client'
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useSyncExternalStore, type RefObject } from 'react'
import { pickMarket, pickStation, stationsOf, type Market, type Station, type StationKey } from '@/lib/markets'
import { STALL_TIMEOUT_MS, initialState, reducer, retryDelayMs, type EpisodeSource, type LiveSource, type PlayerState, type Source } from './state'
import { useOnNow } from '@/lib/schedule/useOnNow'
import { LIVE_FALLBACK_TITLE } from './display'
import { readStoredMarket, storeMarket, subscribeMarket } from './storage'
import { useMediaSession } from './useMediaSession'

export type PlayerApi = {
  state: PlayerState
  markets: Market[]
  /** The radio market whose schedule and "On now" apply (the default market while the music stream is chosen). */
  market: Market | undefined
  /** Everything the station switch offers: the radio markets, then the music stream. */
  stations: Station[]
  /** The chosen station: a radio market or the music stream. */
  station: Station | undefined
  setMarket(key: StationKey): void
  /** Choose a station and start it playing now. */
  playStation(key: StationKey): void
  playLive(): void
  playEpisode(source: EpisodeSource): void
  toggle(): void
  resume(): void
  pause(): void
  stop(): void
  seekBy(deltaSec: number): void
  seekTo(sec: number): void
  audioRef: RefObject<HTMLAudioElement | null>
}

const PlayerContext = createContext<PlayerApi | null>(null)

export function usePlayer(): PlayerApi {
  const ctx = useContext(PlayerContext)
  if (!ctx) throw new Error('usePlayer must be used inside <PlayerProvider>')
  return ctx
}

const liveSourceFor = (m: Station): LiveSource => ({
  kind: 'live',
  marketKey: m.key,
  url: m.streamUrl,
  title: m.kind === 'music' ? m.name : LIVE_FALLBACK_TITLE,
  backupPlayerUrl: m.backupPlayerUrl,
})

export function PlayerProvider({ markets, music = null, children }: { markets: Market[]; music?: Station | null; children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [state, dispatch] = useReducer(reducer, initialState)
  // null on the server and during hydration; the stored choice afterwards.
  const marketKey = useSyncExternalStore(subscribeMarket, readStoredMarket, () => null)
  const stations = useMemo(() => stationsOf(markets, music), [markets, music])
  const station = pickStation(stations, marketKey)
  const market = pickMarket(markets, station?.kind === 'radio' ? station.key : null)

  const statusRef = useRef(state.status)
  useEffect(() => {
    statusRef.current = state.status
  }, [state.status])

  const stallTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearStall = useCallback(() => {
    if (stallTimer.current) clearTimeout(stallTimer.current)
    stallTimer.current = null
  }, [])
  // A connection that stays open without delivering data never raises `error`; this turns it into one.
  const armStall = useCallback(() => {
    clearStall()
    stallTimer.current = setTimeout(() => {
      stallTimer.current = null
      // Only a connection still waiting for data is a failure; a healthy stream may have recovered.
      if (statusRef.current !== 'loading' && statusRef.current !== 'reconnecting') return
      dispatch({ type: 'error', now: Date.now() })
    }, STALL_TIMEOUT_MS)
  }, [clearStall])
  useEffect(() => clearStall, [clearStall])

  useEffect(() => {
    const a = audioRef.current
    // crypto.randomUUID only exists in secure contexts; the LAN lab is plain http.
    if (a && !a.dataset.instance)
      a.dataset.instance = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).slice(2)
  }, [])

  // Only an autoplay block is a user-level pause. Other rejections (AbortError when the
  // src is swapped, network failures) are handled by the element's own events.
  const onPlayRejected = useCallback((err: unknown) => {
    if ((err as { name?: string } | null)?.name === 'NotAllowedError') dispatch({ type: 'userPause' })
  }, [])

  // Last known playback position of the current episode, so a reconnect can resume near it instead of at 0.
  const lastPos = useRef(0)
  const sourceRef = useRef<Source | null>(null)
  useEffect(() => {
    sourceRef.current = state.source
  }, [state.source])
  const pendingRestore = useRef<(() => void) | null>(null)
  const cancelRestore = useCallback(() => {
    if (pendingRestore.current) audioRef.current?.removeEventListener('loadedmetadata', pendingRestore.current)
    pendingRestore.current = null
  }, [])
  const restorePosition = useCallback((a: HTMLAudioElement) => {
    cancelRestore()
    if (sourceRef.current?.kind !== 'episode' || lastPos.current <= 1) return
    const pos = lastPos.current
    const fn = () => { pendingRestore.current = null; a.currentTime = pos }
    pendingRestore.current = fn
    a.addEventListener('loadedmetadata', fn, { once: true })
  }, [cancelRestore])

  const start = useCallback((source: Source) => {
    const a = audioRef.current
    if (!a) return
    lastPos.current = 0
    cancelRestore()
    dispatch({ type: 'load', source })
    armStall()
    a.src = source.url
    a.load()
    a.play().catch(onPlayRejected)
  }, [onPlayRejected, armStall, cancelRestore])

  const playLive = useCallback(() => {
    if (station) start(liveSourceFor(station))
  }, [station, start])

  const playEpisode = useCallback((source: EpisodeSource) => start(source), [start])

  const isActive = state.status === 'playing' || state.status === 'loading' || state.status === 'reconnecting'

  const resume = useCallback(() => {
    const a = audioRef.current
    if (!a || isActive) return
    if (!state.source) return playLive()
    // Live streams rejoin the live edge of the CURRENTLY selected market.
    if (state.source.kind === 'live') return playLive()
    if (state.status === 'failed' || a.error) {
      // A failed episode has given up on its connection: reload it, near where it stopped.
      dispatch({ type: 'load', source: state.source })
      armStall()
      a.src = state.source.url
      a.load()
      restorePosition(a)
    }
    a.play().catch(onPlayRejected)
  }, [isActive, state.source, state.status, playLive, onPlayRejected, armStall, restorePosition])

  const pause = useCallback(() => {
    const a = audioRef.current
    if (!a || !isActive) return
    a.pause()
    clearStall()
    dispatch({ type: 'userPause' })
  }, [isActive, clearStall])

  const seekTo = useCallback((sec: number) => {
    const a = audioRef.current
    if (!a || sourceRef.current?.kind !== 'episode' || !Number.isFinite(sec)) return
    cancelRestore()
    const max = Number.isFinite(a.duration) ? a.duration : Infinity
    a.currentTime = Math.min(Math.max(sec, 0), max)
  }, [cancelRestore])
  const seekBy = useCallback((delta: number) => {
    const a = audioRef.current
    if (a) seekTo(a.currentTime + delta)
  }, [seekTo])

  const toggle = useCallback(() => (isActive ? pause() : resume()), [isActive, pause, resume])

  const stop = useCallback(() => {
    const a = audioRef.current
    if (a) {
      a.pause()
      a.removeAttribute('src')
      a.load()
    }
    clearStall()
    cancelRestore()
    dispatch({ type: 'stop' })
  }, [clearStall, cancelRestore])

  const setMarket = useCallback(
    (key: StationKey) => {
      storeMarket(key)
      const next = pickStation(stations, key)
      const active = state.status === 'playing' || state.status === 'loading' || state.status === 'reconnecting'
      // Live: switch streams only while playing. Episode loaded: choosing a market means "back to live" there.
      if (next && ((state.source?.kind === 'live' && active) || state.source?.kind === 'episode')) start(liveSourceFor(next))
    },
    [stations, state.source, state.status, start],
  )

  const playStation = useCallback(
    (key: StationKey) => {
      storeMarket(key)
      const next = pickStation(stations, key)
      if (next) start(liveSourceFor(next))
    },
    [stations, start],
  )

  // Media element → reducer
  useEffect(() => {
    const a = audioRef.current
    if (!a) return
    const handlers: Array<[string, () => void]> = [
      // load() resets the position to 0 and fires timeupdate; only trust it once metadata is known.
      ['timeupdate', () => { if (sourceRef.current?.kind === 'episode' && a.readyState >= 1) lastPos.current = a.currentTime }],
      ['playing', () => { clearStall(); dispatch({ type: 'playing' }) }],
      // Only one source at a time: starting the main player pauses any other <audio> on the page (e.g. the basic-player fallback).
      ['play', () => {
        document.querySelectorAll('audio').forEach((other) => {
          if (other !== a && !other.paused) other.pause()
        })
      }],
      // `waiting` itself moves playing -> loading, so it may arm from `playing` (the ref lags the dispatch).
      ['waiting', () => { dispatch({ type: 'waiting' }); if (!stallTimer.current && !a.paused) armStall() }],
      // iOS Safari fires spurious `stalled` during healthy playback: only watch a connection still waiting for data.
      ['stalled', () => { if (!a.paused && !stallTimer.current && (statusRef.current === 'loading' || statusRef.current === 'reconnecting')) armStall() }],
      ['pause', () => {
        // `pause` fires before `ended`; let `ended` drive that case.
        // load() on a playing element queues a stale `pause`; ignore it if play() already resumed.
        if (!a.ended && a.paused) dispatch({ type: 'mediaPaused' })
      }],
      ['error', () => { clearStall(); dispatch({ type: 'error', now: Date.now() }) }],
      ['ended', () => { clearStall(); dispatch({ type: 'ended', now: Date.now() }) }],
    ]
    handlers.forEach(([t, fn]) => a.addEventListener(t, fn))
    return () => handlers.forEach(([t, fn]) => a.removeEventListener(t, fn))
  }, [armStall, clearStall])

  // Reconnect loop
  useEffect(() => {
    if (state.status !== 'reconnecting' || !state.source) return
    const src = state.source
    const timer = setTimeout(() => {
      const a = audioRef.current
      if (!a) return
      armStall()
      a.src = src.url
      a.load()
      restorePosition(a)
      a.play().catch(onPlayRejected)
    }, retryDelayMs(state.attempt))
    return () => clearTimeout(timer)
  }, [state.status, state.attempt, state.source, onPlayRejected, armStall, restorePosition])

  // Anything but `loading` cancels the watchdog (a reconnect retry re-arms its own).
  useEffect(() => {
    if (state.status !== 'loading') clearStall()
  }, [state.status, clearStall])

  // Shares the per-market schedule store with the bar/sheet (one fetch); `current` flips as the clock passes a boundary.
  const { current } = useOnNow(market?.key)
  useMediaSession(state, { resume, pause, stop, seekBy, seekTo }, audioRef,
    station?.kind === 'music' ? { program: station.name, artist: station.tagline ?? station.name, artwork: station.artwork } : { program: current?.title, marketName: market?.name })

  const api = useMemo<PlayerApi>(
    () => ({ state, markets, market, stations, station, setMarket, playStation, playLive, playEpisode, toggle, resume, pause, stop, seekBy, seekTo, audioRef }),
    [state, markets, market, stations, station, setMarket, playStation, playLive, playEpisode, toggle, resume, pause, stop, seekBy, seekTo],
  )

  return (
    <PlayerContext.Provider value={api}>
      {children}
      <audio ref={audioRef} preload="none" data-ccm-audio />
    </PlayerContext.Provider>
  )
}
