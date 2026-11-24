/** Which picture a shape is made from (spec §7). Reflections without a photo keep their date tile. */
export function pickSource(i: { storyType: 'news' | 'reflection'; hasPhoto: boolean; shapeOn: boolean }):
  { use: 'photo' } | { use: 'fallback'; reason: 'no-photo' | 'shape-off' } | { use: 'none' } {
  if (!i.hasPhoto) return i.storyType === 'reflection' ? { use: 'none' } : { use: 'fallback', reason: 'no-photo' }
  return i.shapeOn ? { use: 'photo' } : { use: 'fallback', reason: 'shape-off' }
}
