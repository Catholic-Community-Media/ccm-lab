'use client'
import { useDroppable } from '@dnd-kit/core'
import type { Place } from '@/lib/site/boardOps'
import { useBoard, type DragKind } from './boardContext'

export type SlotData =
  | { type: 'card'; place: Place }
  | { type: 'group'; columnId: string; index: number }
  | { type: 'column'; index: number }
  | { type: 'tray' }

const CARD_KINDS: (DragKind | null)[] = ['card', 'new-page', 'new-secure', 'new-link']

/** Whether a drop target accepts what is being dragged. */
export function accepts(data: SlotData, kind: DragKind | null, key: string | null, columnId: string | null): boolean {
  if (!kind) return false
  if (data.type === 'tray') return CARD_KINDS.includes(kind)
  if (data.type === 'column') return kind === 'column' || kind === 'new-column'
  if (data.type === 'group') return kind === 'new-group' || (kind === 'group' && columnId === data.columnId)
  if (!CARD_KINDS.includes(kind)) return false
  const isPage = kind === 'new-page' || kind === 'new-secure' || (kind === 'card' && !!key && key.startsWith('page:'))
  const place = data.place
  if (place.area === 'child') return isPage && key !== place.parentKey
  if (place.area === 'column' && place.zone === 'page') return isPage || (kind === 'card' && !!key?.startsWith('system:'))
  return true
}

const SIZES: Record<SlotData['type'], string> = { card: 'slot--card', group: 'slot--group', column: 'slot--column', tray: '' }

export function Slot({ id, data, label, orientation = 'column' }: { id: string; data: SlotData; label?: string; orientation?: 'column' | 'row' }) {
  const { dragKind, dragKey, dragColumnId, overId } = useBoard()
  const ok = accepts(data, dragKind, dragKey, dragColumnId)
  const { setNodeRef } = useDroppable({ id, data, disabled: !ok })
  const cls = ['slot', SIZES[data.type], orientation === 'row' ? 'slot--row' : '', ok ? 'slot--on' : '', overId === id ? 'slot--over' : ''].filter(Boolean).join(' ')
  return (
    <div ref={setNodeRef} className={cls} data-slot={id} aria-hidden="true">
      {ok && label ? <span className="slot__label">{label}</span> : null}
    </div>
  )
}
