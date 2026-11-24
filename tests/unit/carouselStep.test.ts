import { describe, expect, it } from 'vitest'
import { nextScrollLeft } from '@/components/schedule/carouselStep'

describe('nextScrollLeft', () => {
  it('moves one column (width + gap) and snaps to the column start', () => {
    expect(nextScrollLeft(0, 280, 16, 1, 2000)).toBe(296)
    expect(nextScrollLeft(300, 280, 16, 1, 2000)).toBe(592) // was slightly past col 1 → goes to col 2
    expect(nextScrollLeft(592, 280, 16, -1, 2000)).toBe(296)
  })
  it('clamps to 0 and max', () => {
    expect(nextScrollLeft(0, 280, 16, -1, 2000)).toBe(0)
    expect(nextScrollLeft(1900, 280, 16, 1, 2000)).toBe(2000)
  })
})
