import { clampCrop, defaultCrop } from './crop'
import { LIMITS, SHAPE_KEYS, SHAPES, SPOTS, type PhotoShapes, type ShapeGraphics, type ShapeKey, type Spot } from './shapes'

export type ImgInfo = { width: number; height: number; focalX?: number | null; focalY?: number | null }
type R = Record<string, any>
const obj = (v: unknown): R => (v && typeof v === 'object' ? (v as R) : {})
const spot = (v: unknown, d: Spot): Spot => ((SPOTS as readonly string[]).includes(String(v)) ? (v as Spot) : d)
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)

export const defaultGraphics = (): ShapeGraphics => ({ tag: { id: null, spot: 'top-left' }, credit: { presetId: null, text: null, spot: 'bottom-left' }, logo: { on: false, spot: 'bottom-right' } })

function graphics(raw: unknown): ShapeGraphics {
  const g = obj(raw), d = defaultGraphics(), t = obj(g.tag), c = obj(g.credit), l = obj(g.logo)
  // A typed credit stays untrimmed so a space typed mid-word sticks; creditText trims when drawing.
  return {
    tag: { id: str(t.id), spot: spot(t.spot, d.tag.spot) },
    credit: { presetId: str(c.presetId), text: typeof c.text === 'string' && c.text.trim() ? c.text.slice(0, LIMITS.credit) : null, spot: spot(c.spot, d.credit.spot) },
    logo: { on: l.on === true, spot: spot(l.spot, d.logo.spot) },
  }
}

/** Stored JSON (any shape, possibly missing) → complete settings. Missing = Wide+Social on, crops from the focal point. */
export function normalizePhotoShapes(raw: unknown, img: ImgInfo | null): PhotoShapes {
  const r = obj(raw)
  const out = {} as PhotoShapes
  for (const k of SHAPE_KEYS) {
    const s = obj(r[k]), sh = SHAPES[k]
    const crop = !img ? { x: 0, y: 0, w: 1, h: 1 }
      : s.crop && typeof s.crop === 'object' ? clampCrop(s.crop as never, img, sh.rw, sh.rh) : defaultCrop(img, sh.rw, sh.rh)
    out[k] = { on: sh.always || (typeof s.on === 'boolean' ? s.on : sh.defaultOn), crop, graphics: graphics(s.graphics) }
  }
  return out
}

export function copyGraphicsToAll(ps: PhotoShapes, from: ShapeKey): PhotoShapes {
  const g = ps[from].graphics
  return Object.fromEntries(SHAPE_KEYS.map((k) => [k, { ...ps[k], graphics: structuredClone(g) }])) as PhotoShapes
}
