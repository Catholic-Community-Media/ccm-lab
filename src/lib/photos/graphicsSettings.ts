import { LIMITS, TAG_COLORS, type ShapeGraphics, type TagColor } from './shapes'

export type GraphicsSettings = { tags: { id: string; text: string; color: TagColor }[]; credits: { id: string; text: string }[]; logo: 'mark' | 'horizontal'; fallbackPhotoId: number | null }
type R = Record<string, any>
const arr = (v: unknown): R[] => (Array.isArray(v) ? (v as R[]) : [])

/** The photoGraphics global (any depth) → typed settings. */
export function toGraphicsSettings(doc: unknown): GraphicsSettings {
  const d = (doc && typeof doc === 'object' ? doc : {}) as R
  const fp = d.fallbackPhoto
  return {
    tags: arr(d.tags).filter((t) => t.id && t.text).map((t) => ({ id: String(t.id), text: String(t.text).slice(0, LIMITS.tag), color: (t.color in TAG_COLORS ? t.color : 'navy') as TagColor })),
    credits: arr(d.credits).filter((c) => c.id && c.text).map((c) => ({ id: String(c.id), text: String(c.text).slice(0, LIMITS.credit) })),
    logo: d.logo === 'horizontal' ? 'horizontal' : 'mark',
    fallbackPhotoId: fp && typeof fp === 'object' ? Number(fp.id) || null : Number(fp) || null,
  }
}
export function creditText(c: ShapeGraphics['credit'], s: GraphicsSettings): string | null {
  if (c.text?.trim()) return c.text.trim()
  return c.presetId ? s.credits.find((p) => p.id === c.presetId)?.text ?? null : null
}
export function tagOf(t: ShapeGraphics['tag'], s: GraphicsSettings): { text: string; fill: string; ink: string } | null {
  const found = t.id ? s.tags.find((x) => x.id === t.id) : null
  return found ? { text: found.text.toUpperCase(), ...TAG_COLORS[found.color] } : null
}
