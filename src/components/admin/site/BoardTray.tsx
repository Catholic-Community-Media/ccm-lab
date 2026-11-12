'use client'
import { useMemo, useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { trayRefs } from '@/lib/site/boardOps'
import type { MenuTree } from '@/lib/site/menuTree'
import { useBoard } from './boardContext'
import { BoardCard } from './BoardCard'
import { accepts, type SlotData } from './Slot'

const TABS = ['All', 'Pages', 'Built-in', 'Shows', 'Links'] as const
type Tab = (typeof TABS)[number]

export function BoardTray({ tree }: { tree: MenuTree }) {
  const { items, dragKind, dragKey, dragColumnId, overId } = useBoard()
  const [tab, setTab] = useState<Tab>('All')
  const [q, setQ] = useState('')
  const data: SlotData = { type: 'tray' }
  const ok = accepts(data, dragKind, dragKey, dragColumnId)
  const { setNodeRef } = useDroppable({ id: 'tray', data, disabled: !ok })
  const shown = useMemo(() => {
    const order = { page: 0, system: 1, link: 2 } as const
    const needle = q.trim().toLowerCase()
    return trayRefs(Object.keys(items), tree)
      .map((k) => items[k])
      .filter((i) => {
        if (tab === 'Pages') return i.kind === 'page'
        if (tab === 'Built-in') return i.kind === 'system' && i.source !== 'show'
        if (tab === 'Shows') return i.kind === 'system' && i.source === 'show'
        if (tab === 'Links') return i.kind === 'link'
        return true
      })
      .filter((i) => !needle || i.label.toLowerCase().includes(needle) || i.href.toLowerCase().includes(needle))
      .sort((a, b) => order[a.kind] - order[b.kind] || a.label.localeCompare(b.label))
  }, [items, tree, tab, q])
  return (
    <section ref={setNodeRef} className={`tray${ok ? ' slot--on' : ''}`} data-over={overId === 'tray' ? 'true' : 'false'} aria-label="Not on the menu">
      <div className="tray__head">
        <h2 className="tray__title">Not on the menu</h2>
        <div className="tray__tabs" role="group" aria-label="Show">
          {TABS.map((t) => (
            <button key={t} type="button" className="tab" aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
        <input className="tray__search" type="search" placeholder="Search" aria-label="Search items not on the menu" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="tray__cards">
        {shown.map((i) => (
          <BoardCard key={i.key} cardRef={{ kind: i.kind, id: i.id }} scope="tray" />
        ))}
        {shown.length === 0 ? <p className="hint">Nothing here.</p> : null}
      </div>
    </section>
  )
}
