import { describe, expect, it } from 'vitest'
import { photoShapesOnChange } from '@/lib/photos/onChange'

const prev = { square: { on: true, crop: { x: 0.1, y: 0, w: 0.5, h: 0.5 }, graphics: { tag: { id: 'b', spot: 'top-left' } } } }
describe('photoShapesOnChange', () => {
  it('a photo another story used: start from that story’s shapes', async () => {
    const d = await photoShapesOnChange({ data: { image: 3 }, originalDoc: { image: null }, findPrevious: async (id) => (id === 3 ? prev : null) })
    expect(d.photoShapes).toEqual(prev)
  })
  it('a new photo nobody used: crops reset, graphics kept', async () => {
    const d = await photoShapesOnChange({ data: { image: 4, photoShapes: prev }, originalDoc: { image: 3 }, findPrevious: async () => null })
    expect(d.photoShapes).toEqual({ square: { on: true, graphics: { tag: { id: 'b', spot: 'top-left' } } } })
  })
  it('same photo: untouched', async () => {
    const d = await photoShapesOnChange({ data: { image: 3, photoShapes: prev }, originalDoc: { image: 3 }, findPrevious: async () => null })
    expect(d.photoShapes).toBe(prev)
  })
})
