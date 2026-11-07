'use client'
import { usePlayer } from '@/player/PlayerProvider'

export function PauseRadioPrompt() {
  const { state, pause } = usePlayer()
  if (!['playing', 'loading', 'reconnecting'].includes(state.status)) return null
  return (
    <div className="pause-prompt" role="status">
      <p>Radio is playing. Videos have their own sound.</p>
      <button type="button" onClick={() => pause()}>Pause radio</button>
    </div>
  )
}
