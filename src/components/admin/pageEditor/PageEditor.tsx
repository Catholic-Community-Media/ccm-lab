'use client'
import { Puck, type useGetPuck } from '@puckeditor/core'
import '@puckeditor/core/puck.css'
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { fontVariables } from '@/styles/fonts'
import { richPanelCss } from '@/styles/richColors'
import type { BackLink } from '@/lib/staff/editorNav'
import { TrayItem } from '@/blocks/trayIcons'
import { buildBlocksConfig, type BlocksRole } from '@/blocks/config'
import { layoutJson, savedAgo } from '@/lib/blocks/autosave'
import type { PageLayout } from '@/lib/blocks/layout'
import type { ShowHeaderPreview } from '@/lib/shows/headerPreview'
import { STALE_MESSAGE } from '@/lib/site/staleSave'
import { EditorActions, type SaveMessage } from './EditorActions'
import { HistoryPanel } from './HistoryPanel'
import { ShowHeaderBand } from './ShowHeaderBand'
import { saveLayout, SaveError, type EditorTarget } from './editorApi'
import { useAutosave } from './useAutosave'
import { useInitialUi, VIEWPORTS } from './previewLayout'
import './pageEditor.css'

type Props = {
  target: EditorTarget; title: string; hint: string; back: BackLink; viewHref: string | null; status: 'draft' | 'published'
  state?: string | null; role: Exclude<BlocksRole, 'public'>; initial: PageLayout; version: string; previewCss: string
  /** Show pages: the header from the show's settings, shown read-only above the modules. */
  showHeader?: ShowHeaderPreview | null
}

// Puck's `overrides` must keep the SAME component identity across renders: a fresh function component each render makes React
// remount everything beneath it (the whole preview and any inline editor, dropping focus after the first keystroke).
// So the override components are stable and the changing header comes in through context.
const HeaderContext = createContext<ReactNode>(null)
const HeaderSlot = () => <>{useContext(HeaderContext)}</>
const PreviewCssContext = createContext('')
const ShowHeaderContext = createContext<ShowHeaderPreview | null>(null)
/** Puts the public site's next/font on the preview document: the variable classes, plus the matching @font-face and class rules copied from this (admin) document. */
function useSiteFonts(doc: Document | undefined) {
  useLayoutEffect(() => {
    if (!doc) return
    const classes = fontVariables.split(' ')
    doc.documentElement.classList.add(...classes)
    const copied: string[] = []
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList
      try { rules = sheet.cssRules } catch { continue }
      for (const r of Array.from(rules)) {
        if (r instanceof CSSFontFaceRule || (r instanceof CSSStyleRule && classes.some((c) => r.selectorText.includes(`.${c}`)))) copied.push(r.cssText)
      }
    }
    const el = doc.createElement('style')
    el.dataset.siteFonts = ''
    el.textContent = copied.join('\n')
    doc.head.appendChild(el)
    return () => { el.remove(); doc.documentElement.classList.remove(...classes) }
  }, [doc])
}
function PreviewFrame({ children, document: doc }: { children: ReactNode; document?: Document }) {
  useSiteFonts(doc)
  const showHeader = useContext(ShowHeaderContext)
  return <><style>{useContext(PreviewCssContext)}</style>{showHeader ? <ShowHeaderBand h={showHeader} /> : null}{children}</>
}
const TopContext = createContext<ReactNode>(null)
/** Puck's `header` override: our bar (Back, what is being edited, the hint) above Puck's own header. */
function HeaderWithTop({ children }: { children?: ReactNode; actions?: ReactNode }) {
  return <div className="pe-head">{useContext(TopContext)}{children}</div>
}
function EditorTop({ title, hint, back }: { title: string; hint: string; back: BackLink }) {
  return (
    <div className="pe-top">
      {/* A full page load on purpose: leaving the editor drops Puck and its state entirely. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className="pe-top__back" href={back.href} aria-label={back.label}>← Back</a>
      <div className="pe-top__text">
        <h1 className="pe-top__title">{title}</h1>
        <p className="pe-top__hint">{hint}</p>
      </div>
    </div>
  )
}
const OVERRIDES = { iframe: PreviewFrame, header: HeaderWithTop, headerActions: HeaderSlot, drawerItem: TrayItem }

type Saved = { kind: 'Draft saved' | 'Published'; at: number }

// The side-panel editor is in the admin document (no tokens.css): show the brand colours with their light shades.
const RICH_PANEL_CSS = richPanelCss()

export function PageEditor(p: Props) {
  const config = useMemo(() => buildBlocksConfig({ role: p.role, zone: p.target.kind === 'show' ? 'show' : 'page' }), [p.role, p.target.kind])
  const [dirty, setDirtyState] = useState(false)
  const dirtyRef = useRef(false)
  const lastChange = useRef(0)
  const hold = useRef<string | null>(null) // JSON of a just-restored layout: no autosave until staff edit further or save
  const latest = useRef<PageLayout>(p.initial) // newest layout Puck reported
  const savedJson = useRef(layoutJson(p.initial)) // what the server has; onChange on mount/no-op re-renders must not read as an edit
  const puck = useRef<(() => ReturnType<ReturnType<typeof useGetPuck>>) | null>(null)
  const base = useRef(p.version) // the updatedAt this tab last saw; every save is checked against it
  const [busy, setBusy] = useState(false)
  const [stale, setStale] = useState(false)
  const [published, setPublished] = useState(p.status === 'published')
  const [message, setMessage] = useState<SaveMessage | null>(null)
  const [saved, setSaved] = useState<Saved | null>(null)
  const [restored, setRestored] = useState<string | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const isPage = p.target.kind === 'page'
  // Puck reads `ui` once, at start-up, and it needs the screen size: Puck mounts once the browser has measured (null on the server).
  const ui = useInitialUi()

  const setDirty = (d: boolean) => { dirtyRef.current = d; setDirtyState(d) }

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirtyRef.current) e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  function onChange(data: PageLayout) {
    latest.current = data
    const json = layoutJson(data)
    if (hold.current !== null && json !== hold.current) hold.current = null // a further edit lifts the hold
    if (json === savedJson.current) return
    if (hold.current !== null) return // the restore's own change event
    lastChange.current = Date.now()
    if (!dirtyRef.current) setDirty(true)
  }

  async function save(layout: PageLayout, publish: boolean, autosave = false) {
    setBusy(true)
    setMessage(null)
    const json = layoutJson(layout)
    try {
      base.current = await saveLayout(p.target, layout, base.current, publish, autosave)
      savedJson.current = json
      hold.current = null
      if (publish) setPublished(true)
      // Edits made while the save was in flight keep the editor dirty.
      setDirty(layoutJson(latest.current) !== json)
      setRestored(null)
      setSaved({ kind: publish ? 'Published' : 'Draft saved', at: Date.now() })
    } catch (e) {
      const isStale = e instanceof SaveError && e.stale
      if (isStale) setStale(true)
      lastChange.current = Date.now() // back off: wait a full quiet period before autosave tries again
      setMessage({ kind: 'error', text: isStale ? STALE_MESSAGE : e instanceof Error ? e.message : 'Couldn’t save' })
    } finally {
      setBusy(false)
    }
  }

  const now = useAutosave({ enabled: isPage, dirty, busy, stale, lastChange, run: () => { if (hold.current === null) void save(latest.current, false, true) } })

  let status: string | null = null
  if (busy) status = 'Saving…'
  else if (restored && dirty) status = `Restored the version from ${restored} — Save draft or Publish to keep it`
  else if (dirty) status = 'Unsaved changes'
  else if (saved) status = `${saved.kind} ${savedAgo(now - saved.at)}`

  return (
    <div className={`pe ${fontVariables}`}>
      <style>{RICH_PANEL_CSS}</style>
      <TopContext.Provider value={<EditorTop title={p.title} hint={p.hint} back={p.back} />}>
      <PreviewCssContext.Provider value={p.previewCss}>
      <ShowHeaderContext.Provider value={p.showHeader ?? null}>
        <HeaderContext.Provider value={(
          <EditorActions target={p.target} state={p.state} viewHref={p.viewHref} published={published}
            busy={busy} stale={stale} message={message} status={status} puckRef={puck}
            onHistory={() => setHistoryOpen(true)} onSave={save} />
        )}>
          {ui ? <Puck
            config={config}
            data={p.initial}
            headerTitle={p.title}
            viewports={VIEWPORTS}
            ui={ui}
            onChange={(d) => onChange(d as PageLayout)}
            overrides={OVERRIDES}
          /> : null}
        </HeaderContext.Provider>
      </ShowHeaderContext.Provider>
      </PreviewCssContext.Provider>
      </TopContext.Provider>
      {historyOpen && p.target.kind === 'page' ? (
        <HistoryPanel pageId={p.target.id} onClose={() => setHistoryOpen(false)} onRestore={(layout, when) => {
          const getPuck = puck.current
          if (!getPuck) { setMessage({ kind: 'error', text: 'Couldn’t restore that version' }); setHistoryOpen(false); return }
          getPuck().dispatch({ type: 'setData', data: layout })
          hold.current = layoutJson(getPuck().appState.data)
          lastChange.current = Date.now()
          setRestored(when)
          setMessage(null)
          setDirty(true)
          setHistoryOpen(false)
        }} />
      ) : null}
    </div>
  )
}
