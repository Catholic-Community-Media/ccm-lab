/** Scroll position one day-column forward or back, snapped to column starts, clamped to [0, max]. */
export function nextScrollLeft(current: number, colWidth: number, gap: number, dir: 1 | -1, max: number): number {
  const step = colWidth + gap
  const idx = dir === 1 ? Math.floor(current / step + 0.01) + 1 : Math.ceil(current / step - 0.01) - 1
  return Math.min(max, Math.max(0, idx * step))
}
