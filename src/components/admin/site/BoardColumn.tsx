'use client'
import { Fragment, useState } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { refKey, type Column } from '@/lib/site/menuTree'
import { useBoard } from './boardContext'
import { BoardCard } from './BoardCard'
import { BoardGroup } from './BoardGroup'
import { RenameInput } from './RenameInput'
import { Slot } from './Slot'

export function BoardColumn({ column }: { column: Column }) {
  const ctx = useBoard()
  const [editing, setEditing] = useState(false)
  const auto = ctx.autoRename === `column:${column.id}`
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({ id: `column:${column.id}`, data: { type: 'column', columnId: column.id, label: column.label } })
  const id = column.id
  return (
    <section ref={setNodeRef} className={`col${isDragging ? ' is-dragging' : ''}`} aria-label={`Column ${column.label}`}>
      <header className="col__head" onPointerDown={listeners?.onPointerDown as React.PointerEventHandler}>
        <button ref={setActivatorNodeRef} type="button" className="handle" aria-label={`Move column ${column.label}`} {...attributes} onKeyDown={listeners?.onKeyDown as React.KeyboardEventHandler}>⠿</button>
        {editing || auto ? (
          <RenameInput
            value={column.label}
            label="Column name"
            autoSelect={auto}
            onDone={(v) => {
              setEditing(false)
              ctx.clearAutoRename()
              if (v && v !== column.label) ctx.renameColumn(id, v)
            }}
          />
        ) : (
          <>
            <h2 className="col__title">{column.label}</h2>
            <button type="button" className="icon-btn" aria-label={`Rename column ${column.label}`} onClick={() => setEditing(true)}>✎</button>
          </>
        )}
        <button type="button" className="icon-btn" aria-label={`Remove column ${column.label}`} onClick={() => ctx.removeColumn(id)}>✕</button>
      </header>
      <div className="col__page">
        <span className="chip chip--dark">Column is a page</span>
        {column.page ? (
          <>
            <BoardCard cardRef={column.page} scope="col" />
            <label className="field-inline">
              <span>Overview link text</span>
              <input
                key={column.overviewLabel ?? ''}
                defaultValue={column.overviewLabel ?? ''}
                placeholder={`All of ${column.label}`}
                maxLength={100}
                data-no-drag
                onBlur={(e) => {
                  if (e.currentTarget.value.trim() !== (column.overviewLabel ?? '')) ctx.setOverview(id, e.currentTarget.value.trim())
                }}
              />
            </label>
          </>
        ) : (
          <Slot id={`pg:${id}`} data={{ type: 'card', place: { area: 'column', columnId: id, zone: 'page', index: 0 } }} label="Drop a page here to make the label clickable" />
        )}
        {!column.page ? <p className="hint">Drop a page here to make the label clickable</p> : null}
      </div>
      <div className="col__cards">
        {column.loose.map((c, i) => (
          <Fragment key={refKey(c)}>
            <Slot id={`l:${id}:${i}`} data={{ type: 'card', place: { area: 'column', columnId: id, zone: 'loose', index: i } }} />
            <BoardCard cardRef={c} scope="col" />
          </Fragment>
        ))}
        <Slot id={`l:${id}:${column.loose.length}`} data={{ type: 'card', place: { area: 'column', columnId: id, zone: 'loose', index: column.loose.length } }} label="Drop a card here" />
      </div>
      <div className="col__groups">
        {column.groups.map((g, i) => (
          <Fragment key={g.id}>
            <Slot id={`gs:${id}:${i}`} data={{ type: 'group', columnId: id, index: i }} label="Drop a group here" />
            <BoardGroup columnId={id} group={g} />
          </Fragment>
        ))}
        <Slot id={`gs:${id}:${column.groups.length}`} data={{ type: 'group', columnId: id, index: column.groups.length }} label="Drop a group here" />
      </div>
      <button type="button" className="btn btn--ghost col__addgroup" onClick={() => ctx.addGroupTo(id)}>+ Group</button>
      <label className="field-check" data-no-drag>
        <input type="checkbox" checked={!!column.give} onChange={(e) => ctx.setGive(id, e.currentTarget.checked)} />
        <span>Show under the Give button<small>Takes this column off the menu bar; its pages open from Give instead.</small></span>
      </label>
    </section>
  )
}
