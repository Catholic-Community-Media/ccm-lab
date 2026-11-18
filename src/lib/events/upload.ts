import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { MAX_UPLOAD_BYTES } from './types'

type Kind = 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'
const starts = (b: Uint8Array, bytes: number[], at = 0) => bytes.every((x, i) => b[at + i] === x)
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0))

/** File type from the first bytes. Names and browser-sent types are never trusted. */
export function sniffType(b: Uint8Array): Kind | null {
  if (starts(b, [0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (starts(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
  if (starts(b, ascii('RIFF')) && starts(b, ascii('WEBP'), 8)) return 'image/webp'
  if (starts(b, ascii('%PDF-'))) return 'application/pdf'
  return null
}
const EXT: Record<Kind, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }
export const UPLOAD_MSG = { type: 'Please choose a JPEG, PNG or WebP image, or a PDF.', size: 'Please choose a file under 10 MB.', broken: 'We couldn’t read that image. Please try another file.' }

/** Images are decoded and re-encoded (rotated upright; sharp drops EXIF/GPS by default). PDFs are kept as sent. Random file name. */
export async function prepareUpload(f: { data: Buffer; name: string; size: number }) {
  if (f.size > MAX_UPLOAD_BYTES || f.data.length > MAX_UPLOAD_BYTES) return { ok: false as const, error: UPLOAD_MSG.size }
  const kind = sniffType(f.data)
  if (!kind) return { ok: false as const, error: UPLOAD_MSG.type }
  let data = f.data
  if (kind !== 'application/pdf') {
    try {
      const img = sharp(f.data, { limitInputPixels: 40_000_000 }).rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
      data = await (kind === 'image/png' ? img.png() : kind === 'image/webp' ? img.webp({ quality: 85 }) : img.jpeg({ quality: 85, mozjpeg: true })).toBuffer()
    } catch { return { ok: false as const, error: UPLOAD_MSG.broken } }
  }
  return { ok: true as const, file: { data, mimetype: kind, name: `submission-${randomUUID()}.${EXT[kind]}`, size: data.length } }
}
