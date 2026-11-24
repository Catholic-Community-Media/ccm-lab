/** Index of the segment on the air at `now` (start inclusive, end exclusive), or -1. Instants, so no time-zone maths. */
export function findOnAir(items: { start: number; end: number }[], now: number): number {
  return items.findIndex((i) => Number.isFinite(i.start) && Number.isFinite(i.end) && i.start <= now && now < i.end)
}
