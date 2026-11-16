import type { StaffHome } from '@/lib/staff/getStaffHome'
import type { Tile } from '@/lib/staff/tools'
import { fontVariables } from '@/styles/fonts'
import '../screens/screens.css'

function TileLink({ tile, size }: { tile: Tile; size: 'big' | 'main' | 'small' }) {
  return (
    <a className={`cs__tile cs__tile--${size}`} href={tile.href}>
      <span className="cs__tile-label">{tile.label}</span>
      {tile.hint ? <span className="cs__tile-hint">{tile.hint}</span> : null}
      {tile.badge ? <span className={`cs__badge${tile.badge === 'On' ? ' cs__badge--on' : ''}`}>{tile.badge}</span> : null}
    </a>
  )
}

function Items({ rows, empty }: { rows: { key: string; title: string; detail: string; href: string }[]; empty: string }) {
  if (!rows.length) return <p className="cs__empty">{empty}</p>
  return (
    <ul className="cs__items">
      {rows.map((r) => (
        <li key={r.key} className="cs__item">
          <a href={r.href}>
            <span className="cs__item-title">{r.title}</span>
            <span className="cs__item-detail">{r.detail}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

export function Home({ home }: { home: StaffHome }) {
  const { tiles } = home
  const hasMain = !!tiles.primary || tiles.main.length > 0
  return (
    <div className={`cs cs--home ${fontVariables}`}>
      <header>
        <h1 className="cs__title">Hello, {home.firstName}</h1>
        <p className="cs__lead">{hasMain ? 'What would you like to do today?' : 'More tools for your role are on the way.'}</p>
      </header>
      {hasMain ? (
        <section aria-labelledby="cs-tools-h" className="cs__section">
          <h2 id="cs-tools-h" className="cs-sr">Your tools</h2>
          <div className="cs__tiles">
            {tiles.primary ? <TileLink tile={tiles.primary} size="big" /> : null}
            {tiles.main.map((t) => <TileLink key={t.id} tile={t} size="main" />)}
          </div>
        </section>
      ) : null}
      {tiles.small.length ? (
        <section aria-labelledby="cs-more-h" className="cs__section">
          <h2 id="cs-more-h" className="cs-sr">More tools</h2>
          <div className="cs__tiles">{tiles.small.map((t) => <TileLink key={t.id} tile={t} size="small" />)}</div>
        </section>
      ) : null}
      {home.attention || home.recent ? (
        <div className="cs__panels">
          {home.attention ? (
            <section aria-labelledby="cs-attn-h" className="cs__panel">
              <h2 id="cs-attn-h">Needs attention</h2>
              <Items rows={home.attention} empty="All caught up" />
            </section>
          ) : null}
          {home.recent ? (
            <section aria-labelledby="cs-recent-h" className="cs__panel">
              <h2 id="cs-recent-h">Recently edited</h2>
              <Items rows={home.recent.map((r) => ({ key: r.key, title: r.title, detail: `${r.who === 'you' ? 'You' : r.who} ${r.verb} · ${r.when}`, href: r.href }))} empty="Nothing edited yet" />
            </section>
          ) : null}
        </div>
      ) : null}
      {tiles.admin.length ? (
        <section aria-labelledby="cs-admin-h" className="cs__section">
          <h2 id="cs-admin-h">Admin</h2>
          <div className="cs__tiles">{tiles.admin.map((t) => <TileLink key={t.id} tile={t} size="small" />)}</div>
        </section>
      ) : null}
    </div>
  )
}
