'use client'
import { createUsePuck } from '@puckeditor/core'
import { allBlocks, type PageLayout } from '@/lib/blocks/layout'
import { columnsNotes } from '@/lib/blocks/warnings'
import { Warning } from './Warning'

const usePuck = createUsePuck()

/**
 * Editor-only notes on a Columns block. Its render gets the slots as components, not data, so this reads the block (and the
 * page's Columns count) from the editor's state. The selector returns a string, so it only re-renders when the notes change.
 */
export function ColumnsEditorNotes({ id }: { id: string }) {
  const text = usePuck((s) => {
    const all = allBlocks(s.appState.data as unknown as PageLayout)
    const me = all.find((b) => b.props.id === id)
    return me ? columnsNotes(me.props, all.filter((b) => b.type === 'Columns').length).join('\n') : ''
  })
  if (!text) return null
  return <>{text.split('\n').map((t) => <Warning key={t} text={t} />)}</>
}
