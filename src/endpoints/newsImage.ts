import type { Endpoint, Payload, PayloadRequest } from 'payload'
import { hasRole } from '@/access/roles'
import { pickSource } from '@/lib/photos/fallback'
import type { GraphicsSettings } from '@/lib/photos/graphicsSettings'
import { normalizePhotoShapes } from '@/lib/photos/settings'
import { SHAPE_KEYS, SHAPES, type ShapeKey, type ShapeSettings } from '@/lib/photos/shapes'
import { clampCrop, defaultCrop } from '@/lib/photos/crop'
import { imageVersion } from '@/lib/photos/version'
import { NEWS_WRITERS } from '@/lib/news/types'

export type MediaForImage = { id: number; filename: string; width: number; height: number; focalX: number | null; focalY: number | null; updatedAt: string }
export type StoryForImage = { id: number; slug: string; type: 'news' | 'reflection'; status: string; publishAt: string | null; updatedAt: string; image: MediaForImage | null; photoShapes: unknown
  inline: Record<string, { photo: MediaForImage | null; shape: 'wide' | 'square'; crop: unknown }> }
type Render = (i: { original: Buffer; crop: { x: number; y: number; w: number; h: number }; out: { w: number; h: number }; graphics?: ShapeSettings['graphics']; settings?: GraphicsSettings }) => Promise<Buffer>
export type Deps = { now: () => number; loadStory: (p: Payload, id: number) => Promise<StoryForImage | null>; loadMedia: (p: Payload, id: number) => Promise<MediaForImage | null>
  loadSettings: (p: Payload) => Promise<GraphicsSettings>; read: (key: string) => Promise<Buffer>; render: Render; navy: (out: { w: number; h: number }) => Promise<Buffer>; log: (m: string) => void }

const LONG = 'public, max-age=86400, s-maxage=604800, immutable', SHORT = 'public, max-age=300', PRIVATE = 'private, no-store'
const jpeg = (b: Buffer, cache: string, extra: Record<string, string> = {}) => new Response(new Uint8Array(b), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': cache, ...extra } })
const notFound = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': SHORT } })
const isLive = (s: StoryForImage, now: number) => s.status === 'published' && (!s.publishAt || Date.parse(s.publishAt) <= now)

export function createNewsImageHandler(d: Deps) {
  return async (req: PayloadRequest): Promise<Response> => {
    const id = Number(req.routeParams?.id), key = String(req.routeParams?.shape ?? '')
    const q = req.searchParams
    const s = Number.isFinite(id) ? await d.loadStory(req.payload, id) : null
    if (!s) return notFound()
    const staff = hasRole(req.user as never, ...NEWS_WRITERS)
    if (!isLive(s, d.now()) && !staff) return notFound()
    const inline = key.startsWith('inline-') ? s.inline[key.slice(7)] : null
    if (!inline && !(SHAPE_KEYS as readonly string[]).includes(key)) return notFound()
    const shapeKey: ShapeKey = inline ? inline.shape : (key as ShapeKey)
    const photo = inline ? inline.photo : s.image
    const out = { w: SHAPES[shapeKey].w, h: SHAPES[shapeKey].h }
    const ps = normalizePhotoShapes(s.photoShapes, photo)
    const shape = ps[shapeKey]
    const src = inline ? (photo ? { use: 'photo' as const } : { use: 'fallback' as const, reason: 'no-photo' as const }) : pickSource({ storyType: s.type, hasPhoto: !!photo, shapeOn: shape.on })
    if (src.use === 'none') return notFound()
    const g = !inline && q.get('g') === '1'
    const settings = g || src.use === 'fallback' ? await d.loadSettings(req.payload) : undefined
    const current = q.get('v') === imageVersion(s.updatedAt, photo?.updatedAt)
    const cache = !isLive(s, d.now()) ? PRIVATE : current ? LONG : SHORT
    const extra: Record<string, string> = q.get('download') === '1' ? { 'Content-Disposition': `attachment; filename="${s.slug}-${inline ? key : shapeKey}.jpg"` } : {}
    const fallback = async (reason: string) => {
      d.log(`news-image fallback story=${s.id} shape=${key} reason=${reason}`)
      const fp = settings?.fallbackPhotoId ?? (await d.loadSettings(req.payload)).fallbackPhotoId
      const fm = fp ? await d.loadMedia(req.payload, fp) : null
      try {
        if (!fm) throw new Error('no fallback photo')
        const original = await d.read(fm.filename)
        const crop = defaultCrop(fm, SHAPES[shapeKey].rw, SHAPES[shapeKey].rh)
        return jpeg(await d.render({ original, crop, out, ...(g ? { graphics: shape.graphics, settings } : {}) }), cache === PRIVATE ? PRIVATE : SHORT, extra)
      } catch { return jpeg(await d.navy(out), cache === PRIVATE ? PRIVATE : SHORT, extra) }
    }
    if (src.use === 'fallback') return fallback(src.reason)
    try {
      const original = await d.read(photo!.filename)
      const crop = inline ? (inline.crop && typeof inline.crop === 'object' ? clampCrop(inline.crop as never, photo!, SHAPES[shapeKey].rw, SHAPES[shapeKey].rh) : defaultCrop(photo!, SHAPES[shapeKey].rw, SHAPES[shapeKey].rh)) : shape.crop
      return jpeg(await d.render({ original, crop, out, ...(g ? { graphics: shape.graphics, settings } : {}) }), cache, extra)
    } catch (e) { return fallback(String((e as Error)?.message).includes('extract') ? 'render-failed' : 'read-failed') }
  }
}

export function createPreviewHandler(d: Deps) {
  return async (req: PayloadRequest): Promise<Response> => {
    if (!hasRole(req.user as never, ...NEWS_WRITERS)) return new Response('Forbidden', { status: 403 })
    const b = (await (req as unknown as Request).json().catch(() => null)) as { imageId?: number; shape?: string; settings?: unknown } | null
    if (!b || !(SHAPE_KEYS as readonly string[]).includes(String(b.shape))) return new Response('Bad request', { status: 400 })
    const shapeKey = b.shape as ShapeKey
    const m = b.imageId ? await d.loadMedia(req.payload, Number(b.imageId)) : null
    const out = { w: SHAPES[shapeKey].w, h: SHAPES[shapeKey].h }
    const settings = await d.loadSettings(req.payload)
    const ps = normalizePhotoShapes({ [shapeKey]: b.settings }, m)
    const original = m ? await d.read(m.filename).catch(() => null) : null
    const body = original ? await d.render({ original, crop: ps[shapeKey].crop, out, graphics: ps[shapeKey].graphics, settings }) : await d.navy(out)
    return jpeg(body, PRIVATE)
  }
}

const media = (m: Record<string, any> | null | undefined): MediaForImage | null => (m && typeof m === 'object' && m.filename ? { id: Number(m.id), filename: String(m.filename), width: Number(m.width) || 1, height: Number(m.height) || 1, focalX: m.focalX ?? null, focalY: m.focalY ?? null, updatedAt: String(m.updatedAt ?? '') } : null)
function inlineBlocks(body: unknown): StoryForImage['inline'] {
  const found: StoryForImage['inline'] = {}
  const walk = (n: any) => {
    if (n?.type === 'block' && n.fields?.blockType === 'storyPhoto' && n.fields.id) found[String(n.fields.id)] = { photo: media(n.fields.photo), shape: n.fields.shape === 'square' ? 'square' : 'wide', crop: n.fields.crop }
    for (const c of n?.children ?? []) walk(c)
  }
  walk((body as { root?: unknown } | null)?.root)
  return found
}
const realDeps: Deps = {
  now: Date.now,
  loadStory: async (payload, id) => {
    const s = await payload.findByID({ collection: 'newsStories', id, depth: 2, overrideAccess: true, disableErrors: true }) as Record<string, any> | null
    return s ? { id: Number(s.id), slug: String(s.slug), type: s.type === 'reflection' ? 'reflection' : 'news', status: String(s.status), publishAt: s.publishAt ?? null, updatedAt: String(s.updatedAt), image: media(s.image), photoShapes: s.photoShapes, inline: inlineBlocks(s.body) } : null
  },
  loadMedia: async (payload, id) => media(await payload.findByID({ collection: 'media', id, depth: 0, overrideAccess: true, disableErrors: true }) as never),
  loadSettings: async (payload) => (await import('@/lib/photos/graphicsSettings')).toGraphicsSettings(await payload.findGlobal({ slug: 'photoGraphics', depth: 0, overrideAccess: true })),
  read: async (key) => (await import('@/lib/r2')).readR2(key),
  render: async (i) => (await import('@/lib/photos/render.server')).renderShape(i),
  navy: async (o) => (await import('@/lib/photos/render.server')).navyFallback(o),
  log: (m) => console.warn(m),
}
export const newsImageEndpoint: Endpoint = { path: '/news-image/:id/:shape', method: 'get', handler: createNewsImageHandler(realDeps) }
export const newsImagePreviewEndpoint: Endpoint = { path: '/news-image/preview', method: 'post', handler: createPreviewHandler(realDeps) }
