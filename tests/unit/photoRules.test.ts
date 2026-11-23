import { describe, expect, it } from 'vitest'
import { clampCrop, defaultCrop, isSoft, toPixels } from '@/lib/photos/crop'
import { pickSource } from '@/lib/photos/fallback'
import { creditText, tagOf, toGraphicsSettings } from '@/lib/photos/graphicsSettings'
import { overlayLayout } from '@/lib/photos/layout'
import { copyGraphicsToAll, defaultGraphics, normalizePhotoShapes } from '@/lib/photos/settings'
import { SHAPES } from '@/lib/photos/shapes'
import { imageVersion, newsImagePath } from '@/lib/photos/version'

const img = { width: 4000, height: 3000, focalX: 50, focalY: 50 }
const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-6)

describe('crop', () => {
  it('the largest box of the ratio, centred on the focal point', () => {
    const c = defaultCrop(img, 1, 1) // square in a 4:3 photo: full height, 3000/4000 wide
    close(c.w, 0.75); close(c.h, 1); close(c.x, 0.125); close(c.y, 0)
  })
  it('a focal point near the edge pushes the box against the edge, never past it', () => {
    const c = defaultCrop({ ...img, focalX: 98 }, 1, 1)
    close(c.x + c.w, 1)
  })
  it('missing focal point = centre', () => {
    expect(defaultCrop({ width: 4000, height: 3000 }, 16, 9)).toEqual(defaultCrop(img, 16, 9))
  })
  it('clampCrop keeps the ratio and the box inside the photo', () => {
    const c = clampCrop({ x: 0.9, y: -0.2, w: 0.5, h: 0.1 }, img, 16, 9)
    expect(c.x + c.w).toBeLessThanOrEqual(1 + 1e-9); expect(c.y).toBeGreaterThanOrEqual(0)
    close((c.w * img.width) / (c.h * img.height), 16 / 9)
  })
  it('toPixels rounds inside the image', () => {
    expect(toPixels({ x: 0.125, y: 0, w: 0.75, h: 1 }, img)).toEqual({ left: 500, top: 0, width: 3000, height: 3000 })
    const p = toPixels({ x: 0.99999, y: 0.99999, w: 0.5, h: 0.5 }, img)
    expect(p.left + p.width).toBeLessThanOrEqual(4000); expect(p.width).toBeGreaterThanOrEqual(1)
  })
  it('a crop under half the output width looks soft', () => {
    expect(isSoft({ x: 0, y: 0, w: 0.1, h: 0.1 }, { width: 4000 }, 1080)).toBe(true) // 400 px < 540
    expect(isSoft({ x: 0, y: 0, w: 0.5, h: 0.5 }, { width: 4000 }, 1080)).toBe(false)
  })
})

describe('settings', () => {
  it('missing settings: Wide and Social on, others off, crops from the focal point, house graphics', () => {
    const ps = normalizePhotoShapes(undefined, img)
    expect(Object.fromEntries(Object.entries(ps).map(([k, v]) => [k, v.on]))).toEqual({ wide: true, social: true, square: false, portrait: false, vertical: false })
    expect(ps.square.crop).toEqual(defaultCrop(img, 1, 1))
    expect(ps.wide.graphics).toEqual(defaultGraphics())
    expect(defaultGraphics()).toEqual({ tag: { id: null, spot: 'top-left' }, credit: { presetId: null, text: null, spot: 'bottom-left' }, logo: { on: false, spot: 'bottom-right' } })
  })
  it('Wide can never be off; bad spots and crops are repaired; typed credits are capped', () => {
    const ps = normalizePhotoShapes({ wide: { on: false }, square: { on: true, crop: { x: 2, y: 0, w: 0.5, h: 0.5 }, graphics: { tag: { id: 't1', spot: 'middle' }, credit: { text: 'x'.repeat(80), spot: 'top-right' } } } }, img)
    expect(ps.wide.on).toBe(true)
    expect(ps.square.graphics.tag).toEqual({ id: 't1', spot: 'top-left' })
    expect(ps.square.graphics.credit.text).toHaveLength(60)
    expect(ps.square.crop.x + ps.square.crop.w).toBeLessThanOrEqual(1 + 1e-9)
  })
  it('a typed credit keeps its spaces while being typed (trimmed only when drawn)', () => {
    expect(normalizePhotoShapes({ wide: { graphics: { credit: { text: 'Photo: ' } } } }, img).wide.graphics.credit.text).toBe('Photo: ')
    expect(normalizePhotoShapes({ wide: { graphics: { credit: { text: '   ' } } } }, img).wide.graphics.credit.text).toBeNull()
  })
  it('no photo yet: crops are the whole frame', () => {
    expect(normalizePhotoShapes(undefined, null).wide.crop).toEqual({ x: 0, y: 0, w: 1, h: 1 })
  })
  it('Copy to all shapes copies graphics, not crops or on/off', () => {
    const ps = normalizePhotoShapes({ social: { graphics: { tag: { id: 'b', spot: 'top-right' } } } }, img)
    const all = copyGraphicsToAll(ps, 'social')
    expect(all.square.graphics.tag).toEqual({ id: 'b', spot: 'top-right' })
    expect(all.square.on).toBe(false)
    expect(all.square.crop).toEqual(ps.square.crop)
  })
})

describe('version', () => {
  it('changes when the story or the photo is saved', () => {
    expect(imageVersion('2026-11-23T19:00:00.000Z', '2026-11-20T10:00:00.000Z')).toBe(`${Date.parse('2026-11-23T19:00:00.000Z')}-${Date.parse('2026-11-20T10:00:00.000Z')}`)
    expect(imageVersion('2026-11-23T19:00:00.000Z', null)).toBe(`${Date.parse('2026-11-23T19:00:00.000Z')}-0`)
  })
  it('paths', () => {
    expect(newsImagePath(7, 'square', '1-2')).toBe('/api/news-image/7/square?v=1-2')
    expect(newsImagePath(7, 'social', '1-2', { g: true, download: true })).toBe('/api/news-image/7/social?v=1-2&g=1&download=1')
  })
})

describe('graphics settings + layout', () => {
  const s = toGraphicsSettings({ tags: [{ id: 'b', text: 'Breaking', color: 'red' }, { id: 'x', text: 'Bad', color: 'purple' }], credits: [{ id: 'c', text: 'Courtesy CNS Photo' }], logo: 'mark', fallbackPhoto: { id: 9 } })
  it('reads the global; unknown colours fall back to navy', () => {
    expect(s.tags[1].color).toBe('navy')
    expect(s.fallbackPhotoId).toBe(9)
    expect(creditText({ presetId: 'c', text: null, spot: 'bottom-left' }, s)).toBe('Courtesy CNS Photo')
    expect(creditText({ presetId: null, text: ' Photo: J. Doe ', spot: 'bottom-left' }, s)).toBe('Photo: J. Doe')
    expect(creditText({ presetId: 'gone', text: null, spot: 'bottom-left' }, s)).toBeNull()
    expect(tagOf({ id: 'b', spot: 'top-left' }, s)).toEqual({ text: 'BREAKING', fill: '#d13239', ink: '#ffffff' })
  })
  const measure = (t: string, px: number) => t.length * px * 0.5
  it('places each graphic in its spot inside the margin', () => {
    const g = { tag: { id: 'b', spot: 'top-right' as const }, credit: { presetId: 'c', text: null, spot: 'bottom-center' as const }, logo: { on: true, spot: 'bottom-left' as const } }
    const boxes = overlayLayout({ w: 1080, h: 1080 }, g, s, measure)
    const m = 1080 * 0.04
    const tag = boxes.find((b) => b.kind === 'tag')!, credit = boxes.find((b) => b.kind === 'credit')!, logo = boxes.find((b) => b.kind === 'logo')!
    close(tag.x + tag.w, 1080 - m); close(tag.y, m)
    close(credit.x + credit.w / 2, 540); close(credit.y + credit.h, 1080 - m)
    close(logo.x, m); close(logo.h, 1080 * 0.12)
  })
  it('long credits are trimmed with an ellipsis to 70% of the width', () => {
    const g = { ...defaultGraphics(), credit: { presetId: null, text: 'A very long credit line that keeps going and going on', spot: 'bottom-left' as const } }
    const wide = (t: string, px: number) => t.length * px // a wide font so 53 chars overflow 70%
    const credit = overlayLayout({ w: 1200, h: 630 }, g, s, wide).find((b) => b.kind === 'credit')!
    expect(credit.text!.endsWith('…')).toBe(true)
    expect(wide(credit.text!, credit.fontPx!)).toBeLessThanOrEqual(1200 * 0.7)
  })
  it('nothing chosen = no boxes', () => {
    expect(overlayLayout({ w: 1600, h: 900 }, defaultGraphics(), s, measure)).toEqual([])
  })
})

describe('pickSource', () => {
  it('photo when there is one and the shape is on; fallback otherwise; reflections without a photo keep their tile', () => {
    expect(pickSource({ storyType: 'news', hasPhoto: true, shapeOn: true })).toEqual({ use: 'photo' })
    expect(pickSource({ storyType: 'news', hasPhoto: false, shapeOn: true })).toEqual({ use: 'fallback', reason: 'no-photo' })
    expect(pickSource({ storyType: 'news', hasPhoto: true, shapeOn: false })).toEqual({ use: 'fallback', reason: 'shape-off' })
    expect(pickSource({ storyType: 'reflection', hasPhoto: false, shapeOn: true })).toEqual({ use: 'none' })
  })
})

it('SHAPES matches the spec', () => {
  expect(Object.values(SHAPES).map((s) => `${s.w}x${s.h}`)).toEqual(['1600x900', '1200x630', '1080x1080', '1080x1350', '1080x1920'])
})
