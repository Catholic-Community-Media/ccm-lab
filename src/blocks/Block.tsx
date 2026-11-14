import type { ReactNode } from 'react'
import type { Width } from '@/lib/blocks/schema'

/** Every module sits in one of three widths: the reading column, wider, or edge to edge. */
export function Block({ width = 'normal', className, children }: { width?: Width; className?: string; children: ReactNode }) {
  return <section className={`blk blk--${width}${className ? ` ${className}` : ''}`}>{children}</section>
}

export const widthField = {
  type: 'radio' as const,
  label: 'Width',
  options: [
    { label: 'Normal', value: 'normal' },
    { label: 'Wide', value: 'wide' },
    { label: 'Full width', value: 'full' },
  ],
}
