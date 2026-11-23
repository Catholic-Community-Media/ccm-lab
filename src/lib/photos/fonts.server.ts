import 'server-only'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import opentype, { type Font } from 'opentype.js'

const dir = path.join(process.cwd(), 'src/assets/fonts')
let fonts: { tag: Font; credit: Font } | null = null
/** A file's own bytes (Node may hand back a slice of a shared pool). */
const ab = (f: string) => { const b = readFileSync(path.join(dir, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer }
const load = () => (fonts ??= { tag: opentype.parse(ab('BarlowCondensed-Bold.ttf')), credit: opentype.parse(ab('Barlow-Medium.ttf')) })

/** Advance width in px of text set in the house fonts. */
export const measure = (text: string, px: number, font: 'tag' | 'credit') => load()[font].getAdvanceWidth(text, px)
/** SVG path data for text, so the overlay needs no installed fonts. */
export const textPath = (text: string, px: number, font: 'tag' | 'credit', x: number, baseline: number) => load()[font].getPath(text, x, baseline, px).toPathData(2)
