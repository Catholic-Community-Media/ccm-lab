import { SPECIAL } from '@/lib/schedule/labels'
import { PROGRAM_TYPE_CELL, PROGRAM_TYPE_KEY, PROGRAM_TYPES } from '@/lib/schedule/programType'
import type { Special } from '@/lib/schedule/typicalWeek'
import { GRID_DAYS, type GridModel } from '@/lib/schedule/weekGrid'
import { PrintButton } from './PrintButton'
import './guide.css'
import './print.css'

/** The printed box shows at most this many (print.css hides the rest) so it cannot push the guide to a second page; the web page lists all. */
const SPECIALS_MAX = 12

type Props = { grid: GridModel; specials: Special[]; weekLabel: string; marketName: string; frequencies: string[]; printedOn: string }

/** The Weekly grid (spec §5) and its printout (spec §6, print.css). Always rendered; guide.css decides when it shows. */
export function ProgramGuide({ grid, specials, weekLabel, marketName, frequencies, printedOn }: Props) {
  // The key lists only the types that appear in this grid.
  const present = new Set(grid.rows.flatMap((r) => r.cells.map((c) => c.type)))
  const keyTypes = PROGRAM_TYPES.filter((t) => present.has(t))
  const anyLive = grid.rows.some((r) => r.cells.some((c) => c.live))
  return (
    <section className="guide" aria-labelledby="guide-h">
      <header className="guide__head">
        <img className="guide__logo" src="/brand/ccm-logo-horizontal-black.svg" alt="Catholic Community Media" width={259} height={40} />
        <div>
          <h2 id="guide-h" className="guide__title">{marketName} program guide</h2>
          {frequencies.length ? <p className="guide__freq">{frequencies.join(' · ')}</p> : null}
          <p className="guide__note">All times Central · Schedule subject to change</p>
        </div>
      </header>
      <p className="guide__lede">A typical week of {marketName} programming. This week’s special programming is listed below the grid.</p>
      <div className="guide__actions"><PrintButton /></div>
      <div className="guide__wrap" role="region" aria-label="Weekly program grid" tabIndex={0}>
        <table className="guide__table">
          <caption className="visually-hidden">A typical week of {marketName} programming, by day and half-hour</caption>
          <thead>
            <tr>
              <th scope="col" className="guide__corner">Time</th>
              {GRID_DAYS.map((d) => <th key={d} scope="col">{d}</th>)}
            </tr>
          </thead>
          <tbody>
            {grid.rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                {r.cells.map((c) => (
                  <td key={c.day} rowSpan={c.rowSpan > 1 ? c.rowSpan : undefined} colSpan={c.colSpan > 1 ? c.colSpan : undefined} data-type={c.type ?? undefined}>
                    {c.live ? <span className="guide__live">LIVE</span> : null}
                    {c.title}
                    {c.type ? <span className="visually-hidden"> ({PROGRAM_TYPE_CELL[c.type]})</span> : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <footer className="guide__foot">
        <ul className="guide__key" aria-label="Key">
          {keyTypes.map((t) => <li key={t} data-type={t}>{PROGRAM_TYPE_KEY[t]}</li>)}
          {anyLive ? <li className="guide__key-live"><span className="guide__live">LIVE</span> Live broadcast</li> : null}
        </ul>
        {specials.length ? (
          <section className="guide__specials" aria-labelledby="guide-specials-h">
            <h3 id="guide-specials-h">{SPECIAL.thisWeek} · {weekLabel}</h3>
            <ul>
              {specials.map((s, i) => <li key={s.id} className={i >= SPECIALS_MAX ? 'guide__extra' : undefined}><strong>{s.title}</strong>, {s.when}</li>)}
              {specials.length > SPECIALS_MAX ? <li className="guide__more">+{specials.length - SPECIALS_MAX} more at catholiccommunityradio.org/schedule</li> : null}
            </ul>
          </section>
        ) : null}
        <p className="guide__printed">catholiccommunityradio.org/schedule · Printed {printedOn}</p>
      </footer>
    </section>
  )
}
