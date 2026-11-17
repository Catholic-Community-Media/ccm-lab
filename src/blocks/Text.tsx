import type { ReactNode } from 'react'
import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'

export function TextBlock({ text, width }: { text?: ReactNode; width?: Width }) {
  return <Block width={width} className="blk-text">{text}</Block>
}
