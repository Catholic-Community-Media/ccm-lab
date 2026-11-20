import type { ReactNode } from 'react'

/** Centred content column: `wide` (page grids) or `reading` (~70 characters a line). */
export function Container({ width = 'wide', as: Tag = 'div', className, children }: { width?: 'reading' | 'wide'; as?: 'div' | 'section' | 'main'; className?: string; children: ReactNode }) {
  return <Tag className={`ui-container ui-container--${width}${className ? ` ${className}` : ''}`}>{children}</Tag>
}
