import type { ReactNode } from 'react'
import { COLUMN_LAYOUTS, type ColumnLayout, type Width } from '@/lib/blocks/schema'
import { Block } from './Block'

/** What Puck hands a render function for a slot prop: a component that renders the slot's blocks (a drop zone in the editor). */
type SlotRender = (props?: { className?: string }) => ReactNode

/**
 * Two or three columns of simple modules (the allowed list and the caps are in schema.ts and enforced by validateLayout).
 * Phones stack the columns in order. Modules in a column always fill it (their own Size is ignored, see blocks.css).
 * The third column renders only for the "three" layout; whatever it holds otherwise stays hidden. `notes`: editor-only warnings.
 */
export function ColumnsBlock({ layout, col1, col2, col3, width, notes }: { layout?: ColumnLayout; col1?: SlotRender; col2?: SlotRender; col3?: SlotRender; width?: Width; notes?: ReactNode }) {
  const l: ColumnLayout = (COLUMN_LAYOUTS as readonly string[]).includes(layout as string) ? layout! : 'equal'
  const cols = l === 'three' ? [col1, col2, col3] : [col1, col2]
  return (
    <Block width={width} className={`blk-columns blk-columns--${l}`}>
      {notes}
      {cols.map((Col, i) => (Col ? <Col key={i} className="blk-columns__col" /> : <div key={i} className="blk-columns__col" />))}
    </Block>
  )
}
