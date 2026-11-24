'use client'
import { SPOTS, type Spot } from '@/lib/photos/shapes'

const LABEL: Record<Spot, string> = { 'top-left': 'Top left', 'top-center': 'Top centre', 'top-right': 'Top right', 'bottom-left': 'Bottom left', 'bottom-center': 'Bottom centre', 'bottom-right': 'Bottom right' }
export function SpotPicker({ name, value, onChange }: { name: string; value: Spot; onChange: (s: Spot) => void }) {
  return (
    <div className="photo-suite__spots" role="radiogroup" aria-label={`${name} position`}>
      {SPOTS.map((s) => (
        <label key={s} className="photo-suite__spot" title={LABEL[s]}>
          <input type="radio" name={`spot-${name}`} checked={value === s} onChange={() => onChange(s)} />
          <span className="photo-suite__sr">{LABEL[s]}</span>
        </label>
      ))}
    </div>
  )
}
