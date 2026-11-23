'use client'
import { useEffect, useMemo, useState } from 'react'
import { useField, useFormFields, useFormModified, useDocumentInfo } from '@payloadcms/ui'
import { copyGraphicsToAll, normalizePhotoShapes } from '@/lib/photos/settings'
import { toGraphicsSettings, type GraphicsSettings } from '@/lib/photos/graphicsSettings'
import { SHAPE_KEYS, SHAPES, type PhotoShapes, type ShapeKey } from '@/lib/photos/shapes'
import { imageVersion, newsImagePath } from '@/lib/photos/version'
import { defaultCrop } from '@/lib/photos/crop'
import { CropArea } from './CropArea'
import { SpotPicker } from './SpotPicker'
import './photo-suite.css'

type Media = { id: number; url: string; width: number; height: number; focalX: number | null; focalY: number | null; updatedAt: string }

export function PhotoSuiteField({ path }: { path: string }) {
  const { value, setValue } = useField<unknown>({ path })
  const imageId = useFormFields(([f]) => { const v = f.image?.value; return v && typeof v === 'object' ? Number((v as { id: number }).id) : v ? Number(v) : null })
  const modified = useFormModified()
  const { id: storyId, savedDocumentData } = useDocumentInfo()
  const updatedAt = savedDocumentData?.updatedAt as string | undefined
  const [loaded, setLoaded] = useState<Media | null>(null)
  const media = loaded && loaded.id === imageId ? loaded : null
  const [gs, setGs] = useState<GraphicsSettings>({ tags: [], credits: [], logo: 'mark', fallbackPhotoId: null })
  const [tab, setTab] = useState<ShapeKey>('wide')
  // "Type your own" chosen but nothing typed yet (an empty credit is stored as none).
  const [typing, setTyping] = useState<Partial<Record<ShapeKey, boolean>>>({})
  const [shot, setShot] = useState<{ tab: ShapeKey; url: string } | null>(null)

  useEffect(() => { fetch('/api/globals/photoGraphics?depth=0', { credentials: 'include' }).then((r) => r.json()).then((d) => setGs(toGraphicsSettings(d))).catch(() => {}) }, [])
  useEffect(() => {
    const preview = shot && shot.tab === tab ? shot.url : null
  if (!imageId) return
    fetch(`/api/media/${imageId}?depth=0`, { credentials: 'include' }).then((r) => r.json()).then((m) => setLoaded({ id: m.id, url: m.url, width: m.width, height: m.height, focalX: m.focalX ?? null, focalY: m.focalY ?? null, updatedAt: m.updatedAt })).catch(() => setLoaded(null))
  }, [imageId])
  const ps: PhotoShapes = useMemo(() => normalizePhotoShapes(value, media), [value, media])
  const cur = ps[tab], sh = SHAPES[tab]
  const save = (next: PhotoShapes) => setValue(next)
  const patch = (k: ShapeKey, p: Partial<PhotoShapes[ShapeKey]>) => save({ ...ps, [k]: { ...ps[k], ...p } })
  const g = cur.graphics

  // Preview: the real server image with the unsaved settings (debounced).
  useEffect(() => {
    if (!media || !cur.on) return
    const t = setTimeout(async () => {
      const r = await fetch('/api/news-image/preview', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ imageId: media.id, shape: tab, settings: cur }) })
      if (r.ok) { const url = URL.createObjectURL(await r.blob()); setShot((old) => { if (old) URL.revokeObjectURL(old.url); return { tab, url } }) }
    }, 400)
    return () => clearTimeout(t)
  }, [media, tab, cur])

  const preview = shot && shot.tab === tab ? shot.url : null
  if (!imageId) return <div className="photo-suite"><p className="photo-suite__muted">Choose a photo above to set its shapes.</p></div>
  if (!media) return <div className="photo-suite"><p className="photo-suite__muted">Loading photo…</p></div>
  const v = imageVersion(updatedAt, media.updatedAt)
  const shareFile = async (k: ShapeKey) => {
    const url = newsImagePath(Number(storyId), k, v, { g: true })
    const blob = await (await fetch(url, { credentials: 'include' })).blob()
    const file = new File([blob], `story-${storyId}-${k}.jpg`, { type: 'image/jpeg' })
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {})
    else window.location.assign(newsImagePath(Number(storyId), k, v, { g: true, download: true }))
  }
  return (
    <div className="photo-suite">
      <h3 className="photo-suite__title">Photo shapes</h3>
      <div className="photo-suite__tabs" role="tablist">
        {SHAPE_KEYS.map((k) => (
          <span key={k} className="photo-suite__tab-wrap">
            <input type="checkbox" aria-label={`Use ${SHAPES[k].label}`} checked={ps[k].on} disabled={SHAPES[k].always} onChange={(e) => patch(k, { on: e.target.checked })} />
            <button type="button" role="tab" aria-selected={tab === k} className="photo-suite__tab" onClick={() => setTab(k)}>{SHAPES[k].label}</button>
          </span>
        ))}
      </div>
      {cur.on ? (
        <div className="photo-suite__body">
          <div>
            <CropArea img={media} rw={sh.rw} rh={sh.rh} outW={sh.w} crop={cur.crop} onChange={(c) => patch(tab, { crop: c })} />
            <button type="button" className="photo-suite__btn photo-suite__btn--ghost" onClick={() => patch(tab, { crop: defaultCrop(media, sh.rw, sh.rh) })}>Reset to focal point</button>
          </div>
          <div className="photo-suite__side">
            <fieldset className="photo-suite__group"><legend>Tag</legend>
              <select value={g.tag.id ?? ''} onChange={(e) => patch(tab, { graphics: { ...g, tag: { ...g.tag, id: e.target.value || null } } })}>
                <option value="">None</option>{gs.tags.map((t) => <option key={t.id} value={t.id}>{t.text}</option>)}
              </select>
              <SpotPicker name="Tag" value={g.tag.spot} onChange={(s) => patch(tab, { graphics: { ...g, tag: { ...g.tag, spot: s } } })} />
            </fieldset>
            <fieldset className="photo-suite__group"><legend>Credit</legend>
              <select aria-label="Credit" value={g.credit.presetId ?? (g.credit.text || typing[tab] ? '__typed' : '')} onChange={(e) => {
                const own = e.target.value === '__typed'
                setTyping((t) => ({ ...t, [tab]: own }))
                patch(tab, { graphics: { ...g, credit: { ...g.credit, presetId: e.target.value && !own ? e.target.value : null, text: own ? g.credit.text : null } } })
              }}>
                <option value="">None</option>{gs.credits.map((c) => <option key={c.id} value={c.id}>{c.text}</option>)}<option value="__typed">Type your own</option>
              </select>
              {g.credit.presetId == null && (g.credit.text != null || typing[tab]) ? <input aria-label="Credit text" placeholder="e.g. Photo: Jane Doe" autoFocus={!g.credit.text} maxLength={60} value={g.credit.text ?? ''} onChange={(e) => patch(tab, { graphics: { ...g, credit: { ...g.credit, text: e.target.value } } })} /> : null}
              <SpotPicker name="Credit" value={g.credit.spot} onChange={(s) => patch(tab, { graphics: { ...g, credit: { ...g.credit, spot: s } } })} />
            </fieldset>
            <fieldset className="photo-suite__group"><legend>CCM logo</legend>
              <label className="photo-suite__check"><input type="checkbox" checked={g.logo.on} onChange={(e) => patch(tab, { graphics: { ...g, logo: { ...g.logo, on: e.target.checked } } })} /> Show the logo</label>
              <SpotPicker name="Logo" value={g.logo.spot} onChange={(s) => patch(tab, { graphics: { ...g, logo: { ...g.logo, spot: s } } })} />
            </fieldset>
            <button type="button" className="photo-suite__btn photo-suite__btn--ghost" onClick={() => save(copyGraphicsToAll(ps, tab))}>Copy to all shapes</button>
            <figure className="photo-suite__preview"><figcaption>Preview</figcaption>{preview ? (/* eslint-disable-next-line @next/next/no-img-element */ <img src={preview} alt={`${sh.label} preview`} />) : <span className="photo-suite__muted">…</span>}</figure>
            <div className="photo-suite__actions">
              {SHAPE_KEYS.filter((k) => ps[k].on).map((k) => (
                <span key={k} className="photo-suite__action">
                  {modified || !storyId ? <span className="photo-suite__muted">{SHAPES[k].label}: Save first</span> : (
                    <>
                      <a className="photo-suite__btn" href={newsImagePath(Number(storyId), k, v, { g: true, download: true })}>Download {SHAPES[k].label}</a>
                      <button type="button" className="photo-suite__btn photo-suite__btn--ghost" onClick={() => void shareFile(k)}>Share…</button>
                    </>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : <p className="photo-suite__muted">Tick {sh.label} to add this shape.</p>}
    </div>
  )
}
