'use client'
import { useDraggable } from '@dnd-kit/core'
import type { DragKind } from './boardContext'

export type AddKind = 'page' | 'secure' | 'link' | 'group' | 'column'
const CHIPS: { kind: AddKind; label: string; drag: DragKind }[] = [
  { kind: 'page', label: 'Add page', drag: 'new-page' },
  { kind: 'secure', label: 'Add secure page', drag: 'new-secure' },
  { kind: 'link', label: 'Add link', drag: 'new-link' },
  { kind: 'group', label: 'Add group', drag: 'new-group' },
  { kind: 'column', label: 'Add column', drag: 'new-column' },
]

function Chip({ chip, onClick }: { chip: (typeof CHIPS)[number]; onClick: (k: AddKind) => void }) {
  const { attributes, listeners, setNodeRef } = useDraggable({ id: `new:${chip.kind}`, data: { type: chip.drag, label: chip.label, addKind: chip.kind } })
  return (
    <button ref={setNodeRef} type="button" className="addchip" {...attributes} {...listeners} onClick={() => onClick(chip.kind)}>
      <span aria-hidden="true">+ </span>{chip.label}
    </button>
  )
}

export function AddBar({ onAdd }: { onAdd: (k: AddKind) => void }) {
  return (
    <div className="addbar" role="toolbar" aria-label="Add to the site">
      <span className="addbar__hint">Drag to the board, or click:</span>
      {CHIPS.map((c) => (
        <Chip key={c.kind} chip={c} onClick={onAdd} />
      ))}
    </div>
  )
}
