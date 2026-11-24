import { describe, expect, it } from 'vitest'
import { storyPhotoInfo, wireImageOf } from '@/lib/news/photoInfo'
import { toGraphicsSettings } from '@/lib/photos/graphicsSettings'

const settings = toGraphicsSettings({ tags: [{ id: 'b', text: 'Breaking', color: 'red' }], credits: [{ id: 'c', text: 'Courtesy CNS Photo' }] })
const media = { id: 3, url: '/api/media/file/a.jpg', filename: 'a.jpg', width: 4000, height: 3000, updatedAt: '2026-11-20T10:00:00.000Z' }
const story = { id: 7, updatedAt: '2026-11-23T19:00:00.000Z', image: media, photoShapes: { wide: { graphics: { tag: { id: 'b', spot: 'top-left' }, credit: { presetId: 'c', spot: 'bottom-left' } } }, social: { on: false } } }
describe('storyPhotoInfo', () => {
  it('Wide clean for the site, tag/credit as data, social falls back to Wide with graphics', () => {
    const v = `${Date.parse(story.updatedAt)}-${Date.parse(media.updatedAt)}`
    expect(storyPhotoInfo(story as never, settings)).toEqual({ wide: `/api/news-image/7/wide?v=${v}`, social: `/api/news-image/7/wide?v=${v}&g=1`, tag: { text: 'BREAKING', tone: 'red', spot: 'top-left' }, credit: { text: 'Courtesy CNS Photo', spot: 'bottom-left' } })
  })
  it('no photo → the Wide address still (fallback image is served there); no tag/credit when unset', () => {
    expect(storyPhotoInfo({ ...story, image: null, photoShapes: null } as never, settings)).toMatchObject({ tag: null, credit: null })
  })
})

describe('wireImageOf', () => {
  it('item, then feed fallback, then the site Fallback photo', () => {
    expect(wireImageOf('a.jpg', 'f.jpg', 's.jpg')).toBe('a.jpg')
    expect(wireImageOf(null, 'f.jpg', 's.jpg')).toBe('f.jpg')
    expect(wireImageOf('', null, '/api/media/file/s.jpg?v=1')).toBe('/api/media/file/s.jpg?v=1')
    expect(wireImageOf(null, null, null)).toBeNull()
  })
})
