'use client'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { filterPicker, type PickerGroup } from '@/lib/staff/picker'

/** Search as you type; ↑/↓ move through the results, Enter opens the highlighted one. Rows are plain links (Tab works too). */
export function PickerList({ groups }: { groups: PickerGroup[] }) {
  const [q, setQ] = useState('')
  const [activeRaw, setActive] = useState(0)
  const uid = useId()
  const listId = `${uid}-list`
  const input = useRef<HTMLInputElement>(null)
  const shown = useMemo(() => filterPicker(groups, q), [groups, q])
  const flat = useMemo(() => shown.flatMap((g) => g.rows), [shown])
  const active = Math.min(Math.max(activeRaw, 0), Math.max(flat.length - 1, 0)) // never past the filtered list
  const indexOf = useMemo(() => new Map(flat.map((r, i) => [r.key, i])), [flat])
  useEffect(() => { input.current?.focus() }, [])
  useEffect(() => { document.querySelector('.cs [data-active="true"]')?.scrollIntoView({ block: 'nearest' }) }, [active])
  const rowId = (key: string) => `${uid}-row-${key.replace(/[^A-Za-z0-9_-]/g, '_')}`
  const onKey = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return // IME composition in progress
    if (e.key === 'ArrowDown') { e.preventDefault(); if (flat.length) setActive(Math.min(active + 1, flat.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (flat.length) setActive(Math.max(active - 1, 0)) }
    else if (e.key === 'Enter' && flat[active]) { e.preventDefault(); window.location.assign(flat[active].href) }
  }
  return (
    <>
      <label className="cs__search">
        <span className="cs-sr">Find a page</span>
        <input ref={input} type="search" role="combobox" aria-autocomplete="list" aria-controls={listId} aria-expanded={flat.length > 0} aria-activedescendant={flat[active] ? rowId(flat[active].key) : undefined} aria-label="Find a page" placeholder="Search by page name or address" value={q}
          onChange={(e) => { setQ(e.target.value); setActive(0) }} onKeyDown={onKey} />
      </label>
      <p role="status" className="cs-sr">{flat.length === 1 ? '1 result' : `${flat.length} results`}</p>
      {shown.length === 0 ? <p className="cs__empty">Nothing matches “{q}”.</p> : null}
      <div id={listId} role="listbox" aria-label="Pages">
      {shown.map((g) => (
        <section key={g.id} role="group" aria-labelledby={`pk-${g.id}`} className="cs__group">
          <h2 id={`pk-${g.id}`}>{g.title}</h2>
          <ul className="cs__list" role="presentation">
            {g.rows.map((r) => (
              <li key={r.key} role="presentation">
                <a id={rowId(r.key)} role="option" aria-selected={indexOf.get(r.key) === active} href={r.href} className={`cs__row${r.indent ? ' cs__row--child' : ''}`} data-active={indexOf.get(r.key) === active ? 'true' : undefined}>
                  <span className="cs__rowtext">
                    <span className="cs__rowtitle">{r.title}</span>
                    <span className="cs__sub">{r.address}{r.edited ? ` · ${r.edited}` : ''}</span>
                  </span>
                  {r.chip ? <span className={`cs__chip cs__chip--${r.chip.tone}`}>{r.chip.label}</span> : null}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      </div>
    </>
  )
}
