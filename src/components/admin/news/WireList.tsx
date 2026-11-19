'use client'
import { useCallback, useEffect, useState } from 'react'

type Item = { id: number; title: string; summary?: string | null; link: string; image?: string | null; publishedAt: string; featured?: boolean | null; hidden?: boolean | null; topStoryUntil?: string | null; usedBy?: number | { id: number } | null; feed?: { id: number; name: string } | number | null }
type Feed = { id: number; name: string }
const DAY = 86_400_000
const ymd = (t: number) => new Date(t).toISOString().slice(0, 10)
const when = (iso: string) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
const isTop = (i: Item, now: number) => !!i.topStoryUntil && Date.parse(i.topStoryUntil) > now

export function WireList({ publisher }: { publisher: boolean }) {
  const [feeds, setFeeds] = useState<Feed[]>([])
  const [feed, setFeed] = useState('')
  const [q, setQ] = useState('')
  const [items, setItems] = useState<Item[] | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState<number | null>(null)
  const [until, setUntil] = useState<Record<number, string>>({})
  const [now] = useState(() => Date.now())

  useEffect(() => {
    fetch('/api/newsFeeds?limit=100&depth=0&sort=name', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : { docs: [] })).then((b: { docs: Feed[] }) => setFeeds(b.docs)).catch(() => {})
  }, [])

  const load = useCallback(async () => {
    const p = new URLSearchParams({ depth: '1', limit: '50', sort: '-publishedAt' })
    if (feed) p.set('where[feed][equals]', feed)
    if (q.trim()) p.set('where[title][like]', q.trim())
    const r = await fetch(`/api/wireItems?${p}`, { credentials: 'same-origin' })
    if (!r.ok) { setMsg('Couldn’t load the Wire. Reload the page.'); setItems([]); return }
    setItems(((await r.json()) as { docs: Item[] }).docs)
  }, [feed, q])
  useEffect(() => { const t = setTimeout(() => { void load() }, 250); return () => clearTimeout(t) }, [load])

  async function act(item: Item, action: string) {
    setBusy(item.id); setMsg('')
    const until_ = action === 'top' && until[item.id] ? new Date(`${until[item.id]}T23:59:00`).toISOString() : undefined
    const r = await fetch(`/api/news/wire/${item.id}`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, until: until_ }) })
    setBusy(null)
    if (!r.ok) { setMsg(((await r.json().catch(() => ({}))) as { error?: string }).error || 'That didn’t work. Try again.'); return }
    const { item: patch } = (await r.json()) as { item: Partial<Item> }
    setItems((list) => list?.map((x) => (x.id === item.id ? { ...x, ...patch } : x)) ?? null)
  }
  async function write(item: Item) {
    setBusy(item.id); setMsg('')
    const r = await fetch(`/api/news/wire/${item.id}/story`, { method: 'POST', credentials: 'same-origin' })
    if (!r.ok) { setBusy(null); setMsg('Couldn’t start the story. Try again.'); return }
    const { id } = (await r.json()) as { id: number }
    window.location.href = `/admin/collections/newsStories/${id}`
  }

  return (
    <>
      <div className="wire__filters">
        <label>Source
          <select value={feed} onChange={(e) => setFeed(e.target.value)}>
            <option value="">All sources</option>
            {feeds.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </label>
        <label>Search headlines
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Pope" />
        </label>
      </div>
      <p className="wire__msg" role="status">{msg}</p>
      {items === null ? <p>Loading…</p> : items.length === 0 ? <p>Nothing on the Wire{feed || q ? ' for that search' : ' yet'}.</p> : (
        <ul className="wire__list">
          {items.map((i) => {
            const top = isTop(i, now)
            const source = typeof i.feed === 'object' && i.feed ? i.feed.name : ''
            return (
              <li key={i.id} className={`wire__item${i.hidden ? ' wire__item--hidden' : ''}`}>
                <div className="wire__thumb">{i.image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={i.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : null}</div>
                <div className="wire__main">
                  <a className="wire__title" href={i.link} target="_blank" rel="noopener noreferrer">{i.title} <span aria-hidden="true">↗</span><span className="visually-hidden"> (opens the source)</span></a>
                  <p className="wire__meta">{source}{source ? ' · ' : ''}{when(i.publishedAt)}</p>
                  <p className="wire__chips">
                    {top ? <span className="wire__chip wire__chip--top">Top story until {when(i.topStoryUntil!)}</span> : null}
                    {i.featured ? <span className="wire__chip">Featured</span> : null}
                    {i.hidden ? <span className="wire__chip wire__chip--hidden">Hidden</span> : null}
                    {i.usedBy ? <span className="wire__chip">CCM story started</span> : null}
                  </p>
                  <div className="wire__actions">
                    {publisher ? (
                      <>
                        {top ? <button type="button" disabled={busy === i.id} onClick={() => act(i, 'untop')}>Stop Top story</button> : (
                          <span className="wire__top">
                            <button type="button" disabled={busy === i.id} onClick={() => act(i, 'top')}>Top story</button>
                            <label>until <input type="date" value={until[i.id] ?? ymd(now + 2 * DAY)} min={ymd(now)} onChange={(e) => setUntil((u) => ({ ...u, [i.id]: e.target.value }))} /></label>
                          </span>
                        )}
                        <button type="button" disabled={busy === i.id} onClick={() => act(i, i.featured ? 'unfeature' : 'feature')}>{i.featured ? 'Unfeature' : 'Feature'}</button>
                        <button type="button" disabled={busy === i.id} onClick={() => act(i, i.hidden ? 'unhide' : 'hide')}>{i.hidden ? 'Show' : 'Hide'}</button>
                      </>
                    ) : null}
                    <button type="button" className="wire__write" disabled={busy === i.id} onClick={() => write(i)}>Write a CCM story</button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
