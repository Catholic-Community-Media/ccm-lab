import type { ReactNode } from 'react'
import type { Width } from '@/lib/blocks/schema'
import { radioFieldWithHelp } from './FieldShell'

/** Every module sits in one of three widths: the reading column, wider, or edge to edge. */
export function Block({ width = 'normal', className, children }: { width?: Width; className?: string; children: ReactNode }) {
  return <section className={`blk blk--${width}${className ? ` ${className}` : ''}`}>{children}</section>
}

export const widthField = radioFieldWithHelp('Size', 'How wide this module is on a computer screen. On phones everything is full width.', [
  { label: 'Text width', value: 'normal' },
  { label: 'Wide', value: 'wide' },
  { label: 'Full width', value: 'full' },
])
