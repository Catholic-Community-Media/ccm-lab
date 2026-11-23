import { creditText, tagOf, type GraphicsSettings } from './graphicsSettings'
import { HOUSE, type ShapeGraphics, type Spot } from './shapes'

export type Box = { kind: 'tag' | 'credit' | 'logo'; x: number; y: number; w: number; h: number; text?: string; fontPx?: number; fill?: string; ink?: string }
type Measure = (text: string, px: number, font: 'tag' | 'credit') => number

function place(spot: Spot, w: number, h: number, out: { w: number; h: number }, m: number) {
  const [v, hz] = spot.split('-') as ['top' | 'bottom', 'left' | 'center' | 'right']
  const x = hz === 'left' ? m : hz === 'right' ? out.w - m - w : (out.w - w) / 2
  return { x, y: v === 'top' ? m : out.h - m - h }
}

/** Graphics → boxes in output pixels. Pure: the renderer draws them; tests check positions. */
export function overlayLayout(out: { w: number; h: number }, g: ShapeGraphics, s: GraphicsSettings, measure: Measure): Box[] {
  const short = Math.min(out.w, out.h), m = short * HOUSE.margin
  const boxes: Box[] = []
  const tag = tagOf(g.tag, s)
  if (tag) {
    const h = short * HOUSE.tagH, fontPx = h * 0.62, w = measure(tag.text, fontPx, 'tag') + h * 0.8
    boxes.push({ kind: 'tag', ...place(g.tag.spot, w, h, out, m), w, h, text: tag.text, fontPx, fill: tag.fill, ink: tag.ink })
  }
  let credit = creditText(g.credit, s)
  if (credit) {
    const fontPx = short * HOUSE.creditPx, max = out.w * HOUSE.creditMaxW
    if (measure(credit, fontPx, 'credit') > max) {
      while (credit.length > 1 && measure(`${credit}…`, fontPx, 'credit') > max) credit = credit.slice(0, -1).trimEnd()
      credit = `${credit}…`
    }
    const w = measure(credit, fontPx, 'credit') + fontPx, h = fontPx * 1.6
    boxes.push({ kind: 'credit', ...place(g.credit.spot, w, h, out, m), w, h, text: credit, fontPx })
  }
  if (g.logo.on) {
    const h = short * HOUSE.logoH, w = s.logo === 'horizontal' ? h * 4 : h
    boxes.push({ kind: 'logo', ...place(g.logo.spot, w, h, out, m), w, h })
  }
  return boxes
}
