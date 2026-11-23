type R = Record<string, any>
const idOf = (v: unknown) => (v && typeof v === 'object' ? Number((v as R).id) : v == null ? null : Number(v))

/** Story beforeChange: when the photo changes, start from the last story that used it ("Use previous photo"), else drop the crops (they belonged to the old photo) and keep the graphics. */
export async function photoShapesOnChange(i: { data: R; originalDoc?: R | null; findPrevious: (mediaId: number) => Promise<unknown | null> }): Promise<R> {
  const next = idOf(i.data.image), before = idOf(i.originalDoc?.image)
  if (!('image' in i.data) || next === before) return i.data
  if (next == null) return i.data
  const prev = await i.findPrevious(next)
  if (prev) return { ...i.data, photoShapes: prev }
  const ps = (i.data.photoShapes ?? i.originalDoc?.photoShapes ?? null) as R | null
  if (!ps) return i.data
  return { ...i.data, photoShapes: Object.fromEntries(Object.entries(ps).map(([k, v]) => { const { crop: _c, ...rest } = (v ?? {}) as R; return [k, rest] })) }
}
