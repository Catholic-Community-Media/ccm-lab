'use client'
import { Fragment } from 'react'
import { refKey, type CardRef } from '@/lib/site/menuTree'
import { BoardCard } from './BoardCard'
import { Slot } from './Slot'

export function BoardQuickLinks({ quickLinks }: { quickLinks: CardRef[] }) {
  return (
    <section className="quick" aria-label="Quick Links">
      <h2 className="quick__title">Quick Links</h2>
      <div className="quick__list">
        {quickLinks.map((c, i) => (
          <Fragment key={refKey(c)}>
            <Slot id={`q:${i}`} orientation="row" data={{ type: 'card', place: { area: 'quick', index: i } }} />
            <BoardCard cardRef={c} scope="quick" />
          </Fragment>
        ))}
        <Slot id={`q:${quickLinks.length}`} orientation="row" data={{ type: 'card', place: { area: 'quick', index: quickLinks.length } }} label="Drop here" />
        {quickLinks.length === 0 ? <p className="hint">Drag existing pages/links up to add</p> : null}
      </div>
    </section>
  )
}
