'use client'
import { Fragment, useState } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { refKey, type Group } from '@/lib/site/menuTree'
import { useBoard } from './boardContext'
import { BoardCard } from './BoardCard'
import { Slot } from './Slot'
import { RenameInput } from './RenameInput'

export function BoardGroup({ columnId, group }: { columnId: string; group: Group }) {
  const ctx = useBoard()
  const [editing, setEditing] = useState(false)
  const auto = ctx.autoRename === `group:${group.id}`
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({ id: `group:${group.id}`, data: { type: 'group', columnId, groupId: group.id, label: group.title } })
  const zone = { groupId: group.id }
  return (
    <section ref={setNodeRef} className={`group${isDragging ? ' is-dragging' : ''}`} aria-label={`Group ${group.title}`}>
      <div className="group__bar" onPointerDown={listeners?.onPointerDown as React.PointerEventHandler}>
        <button ref={setActivatorNodeRef} type="button" className="handle" aria-label={`Move group ${group.title}`} {...attributes} onKeyDown={listeners?.onKeyDown as React.KeyboardEventHandler}>⠿</button>
        {editing || auto ? (
          <RenameInput
            value={group.title}
            label={`Group name`}
            autoSelect={auto}
            onDone={(v) => {
              setEditing(false)
              ctx.clearAutoRename()
              if (v && v !== group.title) ctx.renameGroup(columnId, group.id, v)
            }}
          />
        ) : (
          <>
            <h3 className="group__title">{group.title}</h3>
            <button type="button" className="icon-btn" aria-label={`Rename group ${group.title}`} onClick={() => setEditing(true)}>✎</button>
          </>
        )}
        <button type="button" className="icon-btn" aria-label={`Remove group ${group.title}`} onClick={() => ctx.removeGroup(columnId, group.id)}>✕</button>
      </div>
      <div className="group__cards">
        {group.cards.map((c, i) => (
          <Fragment key={refKey(c)}>
            <Slot id={`g:${group.id}:${i}`} data={{ type: 'card', place: { area: 'column', columnId, zone, index: i } }} />
            <BoardCard cardRef={c} scope="col" />
          </Fragment>
        ))}
        <Slot id={`g:${group.id}:${group.cards.length}`} data={{ type: 'card', place: { area: 'column', columnId, zone, index: group.cards.length } }} label="Drop a card here" />
      </div>
    </section>
  )
}
