'use client'
import { isActive } from '@/player/labels'
import { usePlayer } from '@/player/PlayerProvider'

export function PauseRadioPrompt() {
  const { state, pause } = usePlayer()
  if (state.source?.kind !== 'live' || !isActive(state)) return null
  return (
    <div className="pause-prompt" role="status">
      <p>Radio is playing. Videos have their own sound.</p>
      <button type="button" onClick={() => pause()}>Pause radio</button>
    </div>
  )
}
