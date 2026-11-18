'use client'
import { Fragment } from 'react'
import { refKey, type GiveButton } from '@/lib/site/menuTree'
import { BoardCard } from './BoardCard'
import { Slot } from './Slot'

/** The header's Give button. Cards here are copies (the menu keeps them); Hidden pages work here too, like the footer. */
export function BoardGive({ give }: { give: GiveButton }) {
  return (
    <section className="quick give-area" aria-label="Give button">
      <h2 className="quick__title">Give button</h2>
      <p className="hint">Give goes straight to the first card in one click. The others list under its ▾ on computers and in the phone menu.</p>
      <div className="give-area__row">
        <span className="chip chip--dark">Give goes to</span>
        <div className="quick__list">
          {give.main ? <BoardCard cardRef={give.main} scope="giveMain" /> : null}
          <Slot id="gm" orientation="row" data={{ type: 'card', place: { area: 'giveMain' } }} label={give.main ? 'Drop here to replace' : 'Drop the donate page here'} />
          {give.main ? null : <p className="hint">Not set: Give goes to /donate</p>}
        </div>
      </div>
      <div className="give-area__row">
        <span className="chip chip--dark">More ways to give</span>
        <div className="quick__list">
          {give.cards.map((c, i) => (
            <Fragment key={refKey(c)}>
              <Slot id={`gv:${i}`} orientation="row" data={{ type: 'card', place: { area: 'give', index: i } }} />
              <BoardCard cardRef={c} scope="give" />
            </Fragment>
          ))}
          <Slot id={`gv:${give.cards.length}`} orientation="row" data={{ type: 'card', place: { area: 'give', index: give.cards.length } }} label="Drop here" />
          {give.cards.length === 0 ? <p className="hint">Drag pages or links here (Coffee Club, circles…)</p> : null}
        </div>
      </div>
    </section>
  )
}
