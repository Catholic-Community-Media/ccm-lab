import { describe, expect, it } from 'vitest'
import { versionMedia, versionedUrl } from '@/lib/media/version'

describe('versionedUrl', () => {
  it('adds ?v=<updatedAt ms>; leaves empty urls and bad dates alone; never doubles', () => {
    expect(versionedUrl('/api/media/file/a.jpg', '2026-11-23T19:00:00.000Z')).toBe('/api/media/file/a.jpg?v=1795460400000')
    expect(versionedUrl(null, '2026-11-23T19:00:00.000Z')).toBeNull()
    expect(versionedUrl('/api/media/file/a.jpg', undefined)).toBe('/api/media/file/a.jpg')
    expect(versionedUrl('/api/media/file/a.jpg?v=1', '2026-11-23T19:00:00.000Z')).toBe('/api/media/file/a.jpg?v=1795460400000')
  })
})

describe('versionMedia', () => {
  it('versions the file, its thumbnail and every size', () => {
    const doc = { updatedAt: '2026-11-23T19:00:00.000Z', url: '/api/media/file/a.jpg', thumbnailURL: null,
      sizes: { card: { url: '/api/media/file/a-640x360.jpg' }, thumb: { url: null } } }
    expect(versionMedia(doc)).toEqual({ ...doc, url: '/api/media/file/a.jpg?v=1795460400000',
      sizes: { card: { url: '/api/media/file/a-640x360.jpg?v=1795460400000' }, thumb: { url: null } } })
  })
})
