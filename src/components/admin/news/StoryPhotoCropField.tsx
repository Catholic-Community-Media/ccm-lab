'use client'
import { useEffect, useMemo, useState } from 'react'
import { useField, useFormFields } from '@payloadcms/ui'
import { clampCrop, defaultCrop } from '@/lib/photos/crop'
import { toGraphicsSettings } from '@/lib/photos/graphicsSettings'
import { SHAPES, type Crop } from '@/lib/photos/shapes'
import { CropArea } from './CropArea'
import './photo-suite.css'

export function StoryPhotoCropField({ path }: { path: string }) {
  const base = path.slice(0, path.lastIndexOf('.'))
  const { value, setValue } = useField<Crop | null>({ path })
  const credit = useField<string>({ path: `${base}.credit` })
  const photoId = useFormFields(([f]) => { const v = f[`${base}.photo`]?.value; return v && typeof v === 'object' ? (v as { id: number }).id : (v as number | undefined) })
  const shape = useFormFields(([f]) => (f[`${base}.shape`]?.value === 'square' ? 'square' : 'wide')) as 'wide' | 'square'
  const [loaded, setLoaded] = useState<{ id: number; url: string; width: number; height: number; focalX: number | null; focalY: number | null } | null>(null)
  const img = loaded && loaded.id === photoId ? loaded : null
  const [presets, setPresets] = useState<string[]>([])
  useEffect(() => { fetch('/api/globals/photoGraphics?depth=0', { credentials: 'include' }).then((r) => r.json()).then((d) => setPresets(toGraphicsSettings(d).credits.map((c) => c.text))).catch(() => {}) }, [])
  useEffect(() => { if (!photoId) return; fetch(`/api/media/${photoId}?depth=0`, { credentials: 'include' }).then((r) => r.json()).then(setLoaded).catch(() => setLoaded(null)) }, [photoId])
  const sh = SHAPES[shape]
  const crop = useMemo(() => (img ? (value ? clampCrop(value, img, sh.rw, sh.rh) : defaultCrop(img, sh.rw, sh.rh)) : null), [img, value, sh])
  if (!img || !crop) return <div className="photo-suite"><p className="photo-suite__muted">Choose a photo to crop it.</p></div>
  return (
    <div className="photo-suite">
      <CropArea img={img} rw={sh.rw} rh={sh.rh} outW={sh.w} crop={crop} onChange={setValue} />
      <button type="button" className="photo-suite__btn photo-suite__btn--ghost" onClick={() => setValue(defaultCrop(img, sh.rw, sh.rh))}>Reset to focal point</button>
      {presets.length ? <p className="photo-suite__muted">Credit: {presets.map((p) => <button key={p} type="button" className="photo-suite__btn photo-suite__btn--ghost" onClick={() => credit.setValue(p)}>{p}</button>)}</p> : null}
    </div>
  )
}
