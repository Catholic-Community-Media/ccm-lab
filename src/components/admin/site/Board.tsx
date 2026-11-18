'use client'
import { Fragment, useMemo, useRef, useState } from 'react'
import {
  DndContext, DragOverlay, MeasuringStrategy, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core'
import {
  addColumn, addFooterColumn, addGroup, moveColumn, moveFooterColumn, removeFooterCard, removeFooterColumn, renameFooterColumn, moveGroup, moveRef, removeColumn, removeGroup, removeGiveCard, removeQuick, renameColumn, renameGroup, revealsCard, setColumnOverview, type Place,
} from '@/lib/site/boardOps'
import { collectRefs, refKey, removeRef, type CardRef, type MenuTree } from '@/lib/site/menuTree'
import type { BoardData } from '@/lib/site/queries'
import { AddBar, type AddKind } from './AddBar'
import { AddDialog, type AddRequest, type AddResult } from './AddDialog'
import { BoardColumn } from './BoardColumn'
import { BoardFooter } from './BoardFooter'
import { BoardGive } from './BoardGive'
import { BoardQuickLinks } from './BoardQuickLinks'
import { BoardTray } from './BoardTray'
import { CardDrawer } from './CardDrawer'
import { loadDoc, patchDoc } from './boardApi'
import { BoardContext, type BoardCtx, type DragKind } from './boardContext'
import { BoardKeyboardSensor, collisionDetection, KEYBOARD_CODES, makeAnnouncements, SafePointerSensor, SCREEN_READER_INSTRUCTIONS } from './boardDnd'
import { accepts, Slot, type SlotData } from './Slot'
import { STALE_MESSAGE } from '@/lib/site/staleSave'
import { useBoardState } from './useBoardState'
import { fontVariables } from '@/styles/fonts'
import './board.css'

type Drag = { kind: DragKind; key: string | null; columnId: string | null; label: string; scope?: string; keyboard: boolean }
const STATUS_TEXT = { idle: '', saving: 'Saving…', saved: 'All changes saved', error: 'Not saved' } as const

export function Board({ data }: { data: BoardData }) {
  const { tree, treeRef, items, undoCount, status, toasts, toast, stale, commit, undo, putItem, dropItem } = useBoardState(data)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [overId, setOverId] = useState<string | null>(null)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [adding, setAdding] = useState<AddRequest | null>(null)
  const [autoRename, setAutoRename] = useState<string | null>(null)
  const lastDrag = useRef(0)

  const sensors = useSensors(
    useSensor(SafePointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(BoardKeyboardSensor, { keyboardCodes: KEYBOARD_CODES }),
  )
  const announcements = useMemo(() => makeAnnouncements({ tree, items }), [tree, items])
  const columnChoices = tree.columns.map((c) => ({ id: c.id, label: c.label }))

  const withNewId = (before: MenuTree, after: MenuTree, kind: 'column' | 'group' | 'footer') => {
    const ids = (t: MenuTree) => (kind === 'column' ? t.columns.map((c) => c.id) : kind === 'footer' ? t.footer.map((f) => f.id) : t.columns.flatMap((c) => c.groups.map((g) => g.id)))
    const old = new Set(ids(before))
    const fresh = ids(after).find((i) => !old.has(i))
    if (fresh) setAutoRename(`${kind}:${fresh}`)
  }

  async function hideChild(key: string) {
    const item = items[key]
    if (!item || item.kind !== 'page' || item.state !== 'inMenu') return
    try {
      const doc = await loadDoc(item.kind, item.id)
      await patchDoc(item.kind, item.id, { state: 'hidden' }, doc._status)
      putItem({ ...item, state: 'hidden' })
      const undoNote = ' Undo moves the card back but doesn’t change the page’s state.'
      toast('info', doc._status === 'draft'
        ? `Child pages don’t show in menus, so ${item.label} will be Hidden once its changes are published.${undoNote}`
        : `Child pages don’t show in menus, so ${item.label} is now Hidden.${undoNote}`)
    } catch (e) {
      toast('error', `Couldn’t hide ${item.label}: ${e instanceof Error ? e.message : 'unknown error'}`)
    }
  }

  // System pages and shows start Hidden in the tray; placing one in the menu is how staff say "show this".
  async function showInMenu(key: string) {
    const item = items[key]
    if (!item || item.state !== 'hidden') return
    try {
      const doc = item.kind === 'page' ? await loadDoc(item.kind, item.id) : undefined
      await patchDoc(item.kind, item.id, { state: 'inMenu' }, doc?._status)
      putItem({ ...item, state: 'inMenu' })
      const undoNote = ' Undo moves the card back but doesn’t change its state.'
      toast('info', doc?._status === 'draft'
        ? `${item.label} will show in the menu once its changes are published.${undoNote}`
        : `${item.label} is now In menu.${undoNote}`)
    } catch (e) {
      toast('error', `Couldn’t put ${item.label} in the menu: ${e instanceof Error ? e.message : 'unknown error'}`)
    }
  }

  function place(ref: CardRef, to: Place) {
    const before = treeRef.current
    commit(moveRef(before, ref, to))
    if (to.area === 'child') void hideChild(refKey(ref))
    else if (revealsCard(before, refKey(ref), to)) void showInMenu(refKey(ref))
  }

  function onDragStart(e: DragStartEvent) {
    const d = e.active.data.current ?? {}
    const key = d.type === 'card' ? (d.key as string) : null
    const label = d.type === 'card' ? (items[key!]?.label ?? '') : String(d.label ?? '')
    setDrag({ kind: d.type as DragKind, key, columnId: (d.columnId as string) ?? null, label, scope: d.scope as string | undefined, keyboard: e.activatorEvent instanceof KeyboardEvent })
  }

  function onDragEnd(e: DragEndEvent) {
    lastDrag.current = Date.now()
    const a = e.active.data.current
    const o = e.over?.data.current as SlotData | undefined
    const wasKeyboard = drag?.keyboard
    setDrag(null)
    setOverId(null)
    if (!a || !o || !drag || !accepts(o, drag.kind, drag.key, drag.columnId)) return
    const t = treeRef.current
    if (a.type === 'card') {
      const ref = a.ref as CardRef
      if (o.type === 'tray') {
        // Quick Links, footer and Give button cards are copies: dropping one on the tray removes just that copy.
        const key = a.key as string
        commit(a.scope === 'quick' ? removeQuick(t, key) : a.scope === 'footer' ? removeFooterCard(t, key) : a.scope === 'give' || a.scope === 'giveMain' ? removeGiveCard(t, key) : moveRef(t, ref, { area: 'tray' }))
      }
      else if (o.type === 'card') place(ref, o.place)
      if (wasKeyboard) setTimeout(() => document.querySelector<HTMLElement>(`[data-card-key="${a.key}"]:not([data-scope="tray"])`)?.focus(), 80)
    } else if (a.type === 'column' && o.type === 'column') commit(moveColumn(t, a.columnId as string, o.index))
    else if (a.type === 'group' && o.type === 'group') commit(moveGroup(t, o.columnId, a.groupId as string, o.index))
    else if (a.type === 'new-column' && o.type === 'column') {
      const next = addColumn(t, 'New column', o.index)
      withNewId(t, next, 'column')
      commit(next)
    } else if (a.type === 'new-group' && o.type === 'group') {
      const next = addGroup(t, o.columnId, 'New group', o.index)
      withNewId(t, next, 'group')
      commit(next)
    } else if ((a.type === 'new-page' || a.type === 'new-secure' || a.type === 'new-link') && (o.type === 'tray' || o.type === 'card')) {
      setAdding({ kind: a.type.slice(4) as 'page' | 'secure' | 'link', place: o.type === 'card' ? o.place : null })
    }
  }

  function onAdd(kind: AddKind) {
    if (kind === 'column') {
      const t = treeRef.current
      const next = addColumn(t, 'New column')
      withNewId(t, next, 'column')
      commit(next)
    } else setAdding({ kind, place: null })
  }

  function onAddDone(r: AddResult) {
    setAdding(null)
    const t = treeRef.current
    if (r.type === 'group') {
      const next = addGroup(t, r.columnId, r.title, r.index)
      commit(next)
      return
    }
    const { ref, info } = r.created
    const item = { key: refKey(ref), kind: ref.kind, id: ref.id, label: info.label, href: info.href, state: info.state, secure: r.kind === 'secure' }
    putItem(item)
    if (r.place) place(ref, r.place)
    toast('info', `Added ${info.label}${r.place ? '' : ' to “Not on the menu”'}`)
  }

  const ctx: BoardCtx = {
    items, dragKind: drag?.kind ?? null, dragKey: drag?.key ?? null, dragColumnId: drag?.columnId ?? null, overId, autoRename,
    clearAutoRename: () => setAutoRename(null),
    recentDrag: () => Date.now() - lastDrag.current < 400,
    openCard: setOpenKey,
    renameColumn: (id, label) => commit(renameColumn(treeRef.current, id, label)),
    setOverview: (id, text) => commit(setColumnOverview(treeRef.current, id, text)),
    removeColumn: (id) => commit(removeColumn(treeRef.current, id)),
    renameGroup: (c, g, title) => commit(renameGroup(treeRef.current, c, g, title)),
    removeGroup: (c, g) => commit(removeGroup(treeRef.current, c, g)),
    addGroupTo: (c) => {
      const t = treeRef.current
      const next = addGroup(t, c, 'New group')
      withNewId(t, next, 'group')
      commit(next)
    },
    addFooterColumn: () => {
      const t = treeRef.current
      const next = addFooterColumn(t, 'New footer column')
      withNewId(t, next, 'footer')
      commit(next)
    },
    renameFooterColumn: (id, heading) => commit(renameFooterColumn(treeRef.current, id, heading)),
    removeFooterColumn: (id) => commit(removeFooterColumn(treeRef.current, id)),
    moveFooterColumn: (id, delta) => commit(moveFooterColumn(treeRef.current, id, delta)),
  }

  const open = openKey ? items[openKey] : undefined
  const placed = open ? collectRefs(tree).some((r) => refKey(r) === openKey) : false

  return (
    <BoardContext.Provider value={ctx}>
      <div className={`sbx ${fontVariables}`}>
      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        accessibility={{ announcements, screenReaderInstructions: SCREEN_READER_INSTRUCTIONS }}
        onDragStart={onDragStart}
        onDragOver={(e) => setOverId(e.over ? String(e.over.id) : null)}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          lastDrag.current = Date.now()
          setDrag(null)
          setOverId(null)
        }}
      >
        <div className={`sb${drag ? ' sb--dragging' : ''}`}>
          <div className="sb__bar">
            <button type="button" className="btn btn--ghost" onClick={undo} disabled={undoCount === 0}>Undo</button>
            <span role="status" className="sb__status" data-status={status}>{STATUS_TEXT[status]}</span>
          </div>
          {stale ? (
            <div role="alert" className="sb__stale">
              <span>{STALE_MESSAGE}</span>
              <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>Reload</button>
            </div>
          ) : null}
          <BoardQuickLinks quickLinks={tree.quickLinks} />
          <BoardGive give={tree.give} />
          <div className="sb__cols">
            {tree.columns.map((c, i) => (
              <Fragment key={c.id}>
                <Slot id={`cs:${i}`} orientation="row" data={{ type: 'column', index: i }} />
                <BoardColumn column={c} />
              </Fragment>
            ))}
            <Slot id={`cs:${tree.columns.length}`} orientation="row" data={{ type: 'column', index: tree.columns.length }} label="Drop a column here" />
            {tree.columns.length === 0 ? <p className="hint">No columns yet. Use “Add column” below.</p> : null}
          </div>
          <BoardTray tree={tree} />
          <BoardFooter footer={tree.footer} />
          <AddBar onAdd={onAdd} />
        </div>
        <DragOverlay dropAnimation={null}>{drag ? <div className="overlay">{drag.label}</div> : null}</DragOverlay>
      </DndContext>
      {open ? (
        <CardDrawer
          key={open.key}
          item={open}
          placed={placed}
          onClose={() => setOpenKey(null)}
          onSaved={putItem}
          onRemove={() => {
            commit(removeRef(treeRef.current, open.key))
            setOpenKey(null)
          }}
          onDeleted={() => {
            commit(removeRef(treeRef.current, open.key))
            dropItem(open.key)
            setOpenKey(null)
            toast('info', `Deleted ${open.label}`)
          }}
        />
      ) : null}
      {adding ? <AddDialog request={adding} columns={columnChoices} onClose={() => setAdding(null)} onDone={onAddDone} /> : null}
      <div className="toasts">
        {toasts.map((t) => (
          <p key={t.id} role={t.kind === 'error' ? 'alert' : 'status'} className={`toast toast--${t.kind}`}>{t.text}</p>
        ))}
      </div>
      </div>
    </BoardContext.Provider>
  )
}
