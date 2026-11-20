import type { CSSProperties, ReactNode } from 'react'

/** Small label. `onair` = green status dot (green never carries text); `liturgical` = a dot in the day's colour (`color` = CSS colour from data). */
export function Chip({ kind, color, children }: { kind: 'onair' | 'category' | 'liturgical'; color?: string; children: ReactNode }) {
  return (
    <span className={`ui-chip ui-chip--${kind}`} style={color ? ({ '--chip-color': color } as CSSProperties) : undefined}>
      {children}
    </span>
  )
}
