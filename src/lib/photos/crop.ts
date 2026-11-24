import type { Crop } from './shapes'

type Img = { width: number; height: number; focalX?: number | null; focalY?: number | null }
const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/** The largest box of ratio rw:rh, centred on the focal point (percent; default centre), kept inside the photo. */
export function defaultCrop(img: Img, rw: number, rh: number): Crop {
  const target = rw / rh, photo = img.width / img.height
  const w = target < photo ? target / photo : 1, h = target < photo ? 1 : photo / target
  const fx = (img.focalX ?? 50) / 100, fy = (img.focalY ?? 50) / 100
  return { x: clamp01(Math.min(1 - w, Math.max(0, fx - w / 2))), y: clamp01(Math.min(1 - h, Math.max(0, fy - h / 2))), w, h }
}

/** Repairs a crop: right ratio (width wins), no bigger than the photo, inside it. */
export function clampCrop(c: Crop, img: { width: number; height: number }, rw: number, rh: number): Crop {
  const k = (rw / rh) * (img.height / img.width) // w = k * h keeps the ratio in fractions
  let w = Math.min(1, Math.max(0.02, Number.isFinite(c.w) ? c.w : 1))
  let h = w / k
  if (h > 1) { h = 1; w = k }
  const x = Math.min(1 - w, Math.max(0, Number.isFinite(c.x) ? c.x : 0)), y = Math.min(1 - h, Math.max(0, Number.isFinite(c.y) ? c.y : 0))
  return { x, y, w, h }
}

export function toPixels(c: Crop, img: { width: number; height: number }) {
  const width = Math.max(1, Math.min(img.width, Math.round(c.w * img.width)))
  const height = Math.max(1, Math.min(img.height, Math.round(c.h * img.height)))
  return { left: Math.min(img.width - width, Math.max(0, Math.round(c.x * img.width))), top: Math.min(img.height - height, Math.max(0, Math.round(c.y * img.height))), width, height }
}

/** Under half the output width in real pixels → "This crop will look soft". */
export const isSoft = (c: Crop, img: { width: number }, outW: number) => c.w * img.width < outW / 2
