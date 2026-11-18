import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import { prepareUpload, sniffType } from '@/lib/events/upload'

describe('sniffType', () => {
  it('reads signatures, not names', () => {
    expect(sniffType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg')
    expect(sniffType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png')
    expect(sniffType(new TextEncoder().encode('RIFF\0\0\0\0WEBPVP8 '))).toBe('image/webp')
    expect(sniffType(new TextEncoder().encode('%PDF-1.7'))).toBe('application/pdf')
    expect(sniffType(new TextEncoder().encode('<svg'))).toBeNull()
  })
})

describe('prepareUpload', () => {
  it('re-encodes JPEGs and strips EXIF/GPS', async () => {
    const withExif = await sharp({ create: { width: 20, height: 10, channels: 3, background: '#3954a5' } })
      .jpeg().withExif({ IFD0: { Copyright: 'secret' } }).toBuffer()
    expect((await sharp(withExif).metadata()).exif).toBeDefined()
    const r = await prepareUpload({ data: withExif, name: 'IMG_1.JPG', size: withExif.length })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.file.mimetype).toBe('image/jpeg')
    expect(r.file.name).toMatch(/^submission-[0-9a-f-]{36}\.jpg$/)
    expect((await sharp(r.file.data).metadata()).exif).toBeUndefined()
  })
  it('keeps PDFs, rejects other types and big files', async () => {
    const pdf = Buffer.from('%PDF-1.4\n%%EOF')
    expect(await prepareUpload({ data: pdf, name: 'x.pdf', size: pdf.length })).toMatchObject({ ok: true, file: { mimetype: 'application/pdf' } })
    expect(await prepareUpload({ data: Buffer.from('<svg/>'), name: 'x.jpg', size: 6 })).toEqual({ ok: false, error: 'Please choose a JPEG, PNG or WebP image, or a PDF.' })
    expect(await prepareUpload({ data: pdf, name: 'x.pdf', size: 11 * 1024 * 1024 })).toEqual({ ok: false, error: 'Please choose a file under 10 MB.' })
  })
})
