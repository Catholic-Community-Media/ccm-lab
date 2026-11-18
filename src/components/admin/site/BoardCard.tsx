'use client'
import { Fragment } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { refKey, type CardRef } from '@/lib/site/menuTree'
import type { BoardItem } from '@/lib/site/queries'
import { useBoard } from './boardContext'
import { Slot } from './Slot'

export type CardScope = 'col' | 'quick' | 'tray' | 'child' | 'footer' | 'giveMain' | 'give'

const STATE_TEXT = { inMenu: 'In menu', hidden: 'Hidden', off: 'Off' } as const

function Icons({ item }: { item: BoardItem }) {
  return (
    <span className="card__icons" aria-hidden="true">
      {item.kind === 'link' ? <span title="Link">🔗</span> : null}
      {item.secure ? <span title="Secure page">🔒</span> : null}
      {item.state === 'off' ? <span title="Off">⊘</span> : null}
      {item.kind === 'system' ? <span className="chip">Built-in</span> : null}
    </span>
  )
}

export function BoardCard({ cardRef, scope }: { cardRef: CardRef; scope: CardScope }) {
  const ctx = useBoard()
  const key = refKey(cardRef)
  const item = ctx.items[key]
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `${scope}:${key}`,
    data: { type: 'card', key, scope, ref: { kind: cardRef.kind, id: cardRef.id } },
  })
  if (!item) return null
  const kids = scope === 'col' ? (cardRef.children ?? []) : []
  const canNest = scope === 'col' && cardRef.kind === 'page'
  return (
    <div className={`card-wrap${isDragging ? ' is-dragging' : ''}`}>
      <button
        ref={setNodeRef}
        type="button"
        className={`card card--${item.state}${scope === 'quick' || scope === 'give' || scope === 'giveMain' ? ' card--pill' : ''}${scope === 'child' ? ' card--child' : ''}`}
        data-card-key={key}
        data-scope={scope}
        {...attributes}
        {...listeners}
        onClick={() => {
          if (!ctx.recentDrag()) ctx.openCard(key)
        }}
      >
        <span className="card__dot" aria-hidden="true" />
        <span className="card__label">{item.label || '(no label)'}</span>
        <Icons item={item} />
        <span className="sr-only">, {STATE_TEXT[item.state]}{item.secure ? ', secure page' : ''}{item.kind === 'link' ? ', link' : ''}</span>
      </button>
      {canNest ? (
        <div className="card__kids">
          {kids.map((k, i) => (
            <Fragment key={refKey(k)}>
              <Slot id={`child:${key}:${i}`} data={{ type: 'card', place: { area: 'child', parentKey: key, index: i } }} />
              <BoardCard cardRef={k} scope="child" />
            </Fragment>
          ))}
          <Slot id={`child:${key}:${kids.length}`} data={{ type: 'card', place: { area: 'child', parentKey: key, index: kids.length } }} label="Drop here to make a child page" />
        </div>
      ) : null}
    </div>
  )
}
