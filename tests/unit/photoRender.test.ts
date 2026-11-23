import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { measure } from '@/lib/photos/fonts.server'
import { navyFallback, renderShape } from '@/lib/photos/render.server'
import { defaultGraphics } from '@/lib/photos/settings'
import { toGraphicsSettings } from '@/lib/photos/graphicsSettings'

const photo = () => sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 30, g: 160, b: 60 } } }).jpeg().toBuffer()
const settings = toGraphicsSettings({ tags: [{ id: 'b', text: 'Breaking', color: 'red' }], credits: [], logo: 'mark' })

describe('renderer', () => {
  it('measures Barlow text (longer text is wider)', () => {
    expect(measure('BREAKING', 40, 'tag')).toBeGreaterThan(measure('LIVE', 40, 'tag'))
  })
  it('crops and resizes to the shape, as JPEG', async () => {
    const out = await renderShape({ original: await photo(), crop: { x: 0, y: 0, w: 0.75, h: 1 }, out: { w: 1080, h: 1080 } })
    const meta = await sharp(out).metadata()
    expect([meta.format, meta.width, meta.height]).toEqual(['jpeg', 1080, 1080])
  })
  it('burns the tag in its spot (red pixels top-left, photo green elsewhere)', async () => {
    const g = { ...defaultGraphics(), tag: { id: 'b', spot: 'top-left' as const } }
    const out = await renderShape({ original: await photo(), crop: { x: 0, y: 0, w: 0.75, h: 1 }, out: { w: 1080, h: 1080 }, graphics: g, settings })
    const { data, info } = await sharp(out).raw().toBuffer({ resolveWithObject: true })
    const px = (x: number, y: number) => { const i = (y * info.width + x) * info.channels; return [data[i], data[i + 1], data[i + 2]] }
    const [r, gg] = px(Math.round(1080 * 0.04) + 6, Math.round(1080 * 0.04) + 6)
    expect(r).toBeGreaterThan(180); expect(gg).toBeLessThan(90)
    const [r2, g2] = px(540, 540)
    expect(g2).toBeGreaterThan(r2)
  })
  it('navy fallback has the right size', async () => {
    const meta = await sharp(await navyFallback({ w: 1200, h: 630 })).metadata()
    expect([meta.width, meta.height]).toEqual([1200, 630])
  })
})
