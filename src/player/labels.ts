import type { PlayerState } from './state'

/** Our own donate page; in the main window it opens in place so the stream keeps playing. */
export const DONATE_URL = '/donate'

export const isActive = (state: PlayerState) =>
  state.status === 'playing' || state.status === 'loading' || state.status === 'reconnecting'

/** Accessible name for any play/pause control (Plan 1 names: "Play live radio", "Pause", "Play"). */
export const toggleLabel = (state: PlayerState) =>
  isActive(state) ? 'Pause' : !state.source || state.source.kind === 'live' ? 'Play live radio' : 'Play'

export function statusText(state: PlayerState): string {
  if (state.status === 'loading') return 'Connecting…'
  if (state.status === 'reconnecting') return 'Reconnecting…'
  if (state.status === 'playing') return 'Playing'
  if (state.status === 'failed') return "Can't reach the stream."
  return ''
}
