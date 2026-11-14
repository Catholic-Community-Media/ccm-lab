'use client'
import { Puck } from '@puckeditor/core'
import '@puckeditor/core/puck.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { buildBlocksConfig, type BlocksRole } from '@/blocks/config'
import type { PageLayout } from '@/lib/blocks/layout'
import { STALE_MESSAGE } from '@/lib/site/staleSave'
import { EditorActions, type SaveMessage } from './EditorActions'
import { saveLayout, SaveError, type EditorTarget } from './editorApi'
import './pageEditor.css'

type Props = {
  target: EditorTarget; title: string; viewHref: string | null; status: 'draft' | 'published'
  state?: string | null; role: Exclude<BlocksRole, 'public'>; initial: PageLayout; version: string; previewCss: string
}

export function PageEditor(p: Props) {
  const config = useMemo(() => buildBlocksConfig({ role: p.role }), [p.role])
  const dirty = useRef(false)
  const base = useRef(p.version) // the updatedAt this tab last saw; every save is checked against it
  const [busy, setBusy] = useState(false)
  const [stale, setStale] = useState(false)
  const [published, setPublished] = useState(p.status === 'published')
  const [message, setMessage] = useState<SaveMessage | null>(null)

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  async function save(layout: PageLayout, publish: boolean) {
    setBusy(true)
    setMessage(null)
    try {
      base.current = await saveLayout(p.target, layout, base.current, publish)
      if (publish) setPublished(true)
      dirty.current = false
      setMessage({ kind: 'ok', text: publish ? 'Published' : 'Draft saved' })
    } catch (e) {
      const isStale = e instanceof SaveError && e.stale
      if (isStale) setStale(true)
      setMessage({ kind: 'error', text: isStale ? STALE_MESSAGE : e instanceof Error ? e.message : 'Couldn’t save' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pe">
      <Puck
        config={config}
        data={p.initial}
        headerTitle={p.title}
        viewports={[{ width: 390, height: 'auto', label: 'Phone' }, { width: 1280, height: 'auto', label: 'Desktop' }]}
        onChange={() => { dirty.current = true }}
        overrides={{
          iframe: ({ children }) => <><style>{p.previewCss}</style>{children}</>,
          headerActions: () => (
            <EditorActions target={p.target} state={p.state} viewHref={p.viewHref} published={published}
              busy={busy} stale={stale} message={message} onSave={save} />
          ),
        }}
      />
    </div>
  )
}
