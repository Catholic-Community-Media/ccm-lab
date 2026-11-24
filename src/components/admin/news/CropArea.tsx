'use client'
import { useRef } from 'react'
import { clampCrop, isSoft } from '@/lib/photos/crop'
import type { Crop } from '@/lib/photos/shapes'

type Img = { url: string; width: number; height: number }
export function CropArea({ img, rw, rh, outW, crop, onChange }: { img: Img; rw: number; rh: number; outW: number; crop: Crop; onChange: (c: Crop) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; c: Crop } | null>(null)
  const set = (c: Crop) => onChange(clampCrop(c, img, rw, rh))
  const onDown = (e: React.PointerEvent) => { (e.target as Element).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, c: crop } }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current, r = box.current?.getBoundingClientRect()
    if (!d || !r) return
    set({ ...d.c, x: d.c.x + (e.clientX - d.x) / r.width, y: d.c.y + (e.clientY - d.y) / r.height })
  }
  const zoom = (w: number) => { const cx = crop.x + crop.w / 2, cy = crop.y + crop.h / 2; const k = w / crop.w; set({ x: cx - w / 2, y: cy - (crop.h * k) / 2, w, h: crop.h * k }) }
  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.05 : 0.01
    const m: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    if (m[e.key]) { e.preventDefault(); set({ ...crop, x: crop.x + m[e.key][0], y: crop.y + m[e.key][1] }) }
  }
  return (
    <div className="photo-suite__crop">
      <div ref={box} className="photo-suite__stage" style={{ aspectRatio: `${img.width} / ${img.height}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img.url} alt="" draggable={false} />
        <div className="photo-suite__frame" role="slider" tabIndex={0} aria-label="Crop position (arrow keys move it)" aria-valuetext={`${Math.round(crop.x * 100)}% from left, ${Math.round(crop.y * 100)}% from top`}
          style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => { drag.current = null }} onKeyDown={onKey} />
      </div>
      <label className="photo-suite__zoom">Zoom
        <input type="range" min={0.1} max={1} step={0.01} value={1.1 - crop.w} onChange={(e) => zoom(Math.max(0.1, 1.1 - Number(e.target.value)))} />
      </label>
      {isSoft(crop, img, outW) ? <p className="photo-suite__warn" role="status">This crop will look soft</p> : null}
    </div>
  )
}
