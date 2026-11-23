import 'server-only'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { toPixels } from './crop'
import { measure, textPath } from './fonts.server'
import type { GraphicsSettings } from './graphicsSettings'
import { overlayLayout, type Box } from './layout'
import type { Crop, ShapeGraphics } from './shapes'

const brand = (f: string) => readFileSync(path.join(process.cwd(), 'public/brand', f), 'utf8')
export const logoSvgFor = (s: GraphicsSettings) => brand(s.logo === 'horizontal' ? 'ccm-logo-horizontal-white.svg' : 'ccm-mark-white.svg')

/** The graphics layer as one SVG the size of the output. */
export function overlaySvg(out: { w: number; h: number }, boxes: Box[], logoSvg: string): string {
  const parts = boxes.map((b) => {
    if (b.kind === 'tag') {
      const base = b.y + b.h / 2 + b.fontPx! * 0.36
      return `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${b.h * 0.18}" fill="${b.fill}"/><path d="${textPath(b.text!, b.fontPx!, 'tag', b.x + b.h * 0.4, base)}" fill="${b.ink}"/>`
    }
    if (b.kind === 'credit') {
      const base = b.y + b.h / 2 + b.fontPx! * 0.35
      return `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${b.h * 0.2}" fill="#0b1220" fill-opacity="0.55"/><path d="${textPath(b.text!, b.fontPx!, 'credit', b.x + b.fontPx! / 2, base)}" fill="#ffffff"/>`
    }
    const inner = logoSvg.replace(/<\?xml[^>]*>/, '').replace(/<svg/, `<svg x="${b.x + b.h * 0.12}" y="${b.y + b.h * 0.12}" width="${b.w - b.h * 0.24}" height="${b.h * 0.76}"`)
    return `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${b.h * 0.18}" fill="#0b1220" fill-opacity="0.45"/>${inner}`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${out.w}" height="${out.h}">${parts.join('')}</svg>`
}

/** Crop → resize → (graphics) → JPEG q85. */
export async function renderShape(i: { original: Buffer; crop: Crop; out: { w: number; h: number }; graphics?: ShapeGraphics; settings?: GraphicsSettings }): Promise<Buffer> {
  const img = sharp(i.original, { failOn: 'none' }).rotate() // honour EXIF orientation
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true }) // raw: no second JPEG pass
  let pipe = sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } }).extract(toPixels(i.crop, { width: info.width, height: info.height })).resize(i.out.w, i.out.h, { fit: 'fill', kernel: 'lanczos3' })
  if (i.graphics && i.settings) {
    const boxes = overlayLayout(i.out, i.graphics, i.settings, measure)
    if (boxes.length) pipe = pipe.composite([{ input: Buffer.from(overlaySvg(i.out, boxes, logoSvgFor(i.settings))), top: 0, left: 0 }])
  }
  return pipe.jpeg({ quality: 85, progressive: true, mozjpeg: true }).toBuffer()
}

/** Used when there is no fallback photo either: brand navy with the CCM mark in the middle. */
export async function navyFallback(out: { w: number; h: number }): Promise<Buffer> {
  const s = Math.min(out.w, out.h) * 0.3
  const mark = brand('ccm-mark-white.svg').replace(/<\?xml[^>]*>/, '').replace(/<svg/, `<svg x="${(out.w - s) / 2}" y="${(out.h - s) / 2}" width="${s}" height="${s}"`)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${out.w}" height="${out.h}"><rect width="100%" height="100%" fill="#3954a5"/>${mark}</svg>`
  return sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toBuffer()
}
