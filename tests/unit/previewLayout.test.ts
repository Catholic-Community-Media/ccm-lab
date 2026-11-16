import { describe, expect, it } from 'vitest'
import { initialUi, VIEWPORTS } from '@/components/admin/pageEditor/previewLayout'

describe('editor preview layout', () => {
  it('offers Phone 390, Tablet 768 and Desktop 1100 (the site column is at most 72rem)', () => {
    expect(VIEWPORTS.map((v) => [v.label, v.width])).toEqual([['Phone', 390], ['Tablet', 768], ['Desktop', 1100]])
  })
  it('collapses the tray under 1200px and keeps it on laptops', () => {
    expect(initialUi(1024, false).leftSideBarVisible).toBe(false)
    expect(initialUi(1199, false).leftSideBarVisible).toBe(false)
    expect(initialUi(1280, false).leftSideBarVisible).toBe(true)
  })
  it('starts at the widest size that fits at a comfortable zoom', () => {
    expect(initialUi(1024, false).viewports.current.width).toBe(768) // tray closed: 692px of canvas
    expect(initialUi(1280, false).viewports.current.width).toBe(768) // tray open: 700px
    expect(initialUi(1440, false).viewports.current.width).toBe(1100) // 860px = 78%
    expect(initialUi(1920, false).viewports.current.width).toBe(1100)
    expect(initialUi(500, false).viewports.current.width).toBe(390)
  })
  it('sets slimmer panels unless staff already resized them', () => {
    expect(initialUi(1440, false)).toMatchObject({ leftSideBarWidth: 248, rightSideBarWidth: 264 })
    expect(initialUi(1440, true)).not.toHaveProperty('leftSideBarWidth')
  })
})
