'use client'
import { Fragment, useState } from 'react'
import { MAX_FOOTER_COLUMNS } from '@/lib/site/boardOps'
import { refKey, type FooterColumn } from '@/lib/site/menuTree'
import { editorHref } from '@/lib/staff/editorNav'
import { useBoard } from './boardContext'
import { BoardCard } from './BoardCard'
import { RenameInput } from './RenameInput'
import { Slot } from './Slot'

function FooterCol({ col, index, count }: { col: FooterColumn; index: number; count: number }) {
  const ctx = useBoard()
  const [editing, setEditing] = useState(false)
  const auto = ctx.autoRename === `footer:${col.id}`
  return (
    <section className="fcol" aria-label={`Footer column ${col.heading}`}>
      <header className="fcol__head">
        {editing || auto ? (
          <RenameInput
            value={col.heading}
            label="Footer column heading"
            autoSelect={auto}
            onDone={(v) => {
              setEditing(false)
              ctx.clearAutoRename()
              if (v && v !== col.heading) ctx.renameFooterColumn(col.id, v)
            }}
          />
        ) : (
          <>
            <h3 className="fcol__title">{col.heading}</h3>
            <button type="button" className="icon-btn" aria-label={`Rename footer column ${col.heading}`} onClick={() => setEditing(true)}>✎</button>
          </>
        )}
        <button type="button" className="icon-btn" aria-label={`Move footer column ${col.heading} left`} disabled={index === 0} onClick={() => ctx.moveFooterColumn(col.id, -1)}>←</button>
        <button type="button" className="icon-btn" aria-label={`Move footer column ${col.heading} right`} disabled={index === count - 1} onClick={() => ctx.moveFooterColumn(col.id, 1)}>→</button>
        <button type="button" className="icon-btn" aria-label={`Remove footer column ${col.heading}`} onClick={() => ctx.removeFooterColumn(col.id)}>✕</button>
      </header>
      <div className="fcol__cards">
        {col.cards.map((c, i) => (
          <Fragment key={refKey(c)}>
            <Slot id={`f:${col.id}:${i}`} data={{ type: 'card', place: { area: 'footer', columnId: col.id, index: i } }} />
            <BoardCard cardRef={c} scope="footer" />
          </Fragment>
        ))}
        <Slot id={`f:${col.id}:${col.cards.length}`} data={{ type: 'card', place: { area: 'footer', columnId: col.id, index: col.cards.length } }} label="Drop here" />
        {col.cards.length === 0 ? <p className="hint">Drag pages or links here</p> : null}
      </div>
    </section>
  )
}

/** Footer link columns. Cards here are copies (the menu keeps them); Hidden pages show in the public footer too. */
export function BoardFooter({ footer }: { footer: FooterColumn[] }) {
  const ctx = useBoard()
  return (
    <section className="foot" aria-label="Footer">
      <div className="foot__head">
        <h2 className="quick__title">Footer</h2>
        <p className="hint">Links in the site footer. In menu and Hidden pages both show here; Off pages don’t.</p>
        {/* A full page load on purpose: the page editor is a separate full-screen view (Puck shouldn't share the board's state). */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="btn btn--ghost" href={editorHref({ kind: 'footerTop' }, 'board')}>Edit announcement bar</a>
      </div>
      <div className="foot__cols">
        {footer.map((col, i) => <FooterCol key={col.id} col={col} index={i} count={footer.length} />)}
        {footer.length < MAX_FOOTER_COLUMNS ? (
          <button type="button" className="btn btn--ghost foot__add" onClick={ctx.addFooterColumn}>+ Add footer column</button>
        ) : null}
      </div>
    </section>
  )
}
