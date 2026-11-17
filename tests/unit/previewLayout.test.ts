import { describe, expect, it } from 'vitest'
import { clampPanel, initialUi, VIEWPORTS } from '@/components/admin/pageEditor/previewLayout'

describe('editor preview layout', () => {
  it('offers Phone 390, Tablet 768 and Desktop 1100 (the site column is at most 72rem)', () => {
    expect(VIEWPORTS.map((v) => [v.label, v.width])).toEqual([['Phone', 390], ['Tablet', 768], ['Desktop', 1100]])
  })
  it('collapses the tray under 1200px and keeps it on laptops', () => {
    expect(initialUi(1024).leftSideBarVisible).toBe(false)
    expect(initialUi(1199).leftSideBarVisible).toBe(false)
    expect(initialUi(1280).leftSideBarVisible).toBe(true)
  })
  it('starts at the widest size that fits at a comfortable zoom', () => {
    expect(initialUi(1024).viewports.current.width).toBe(768) // tray closed: 692px of canvas
    expect(initialUi(1280).viewports.current.width).toBe(768) // tray open: 700px
    expect(initialUi(1440).viewports.current.width).toBe(1100) // 860px = 78%
    expect(initialUi(1920).viewports.current.width).toBe(1100)
    expect(initialUi(500).viewports.current.width).toBe(390)
  })
  it('sets slimmer panels by default', () => {
    expect(initialUi(1440)).toMatchObject({ leftSideBarWidth: 248, rightSideBarWidth: 264 })
  })
  it('caps saved panel widths at 30% of the screen (never under Puck’s 192) and uses them to pick the viewport', () => {
    expect(initialUi(1024, { left: 600, right: 600 })).toMatchObject({ leftSideBarWidth: 307, rightSideBarWidth: 307 })
    expect(initialUi(1440, { left: 100, right: 220 })).toMatchObject({ leftSideBarWidth: 192, rightSideBarWidth: 220 })
    // 600px panels saved on a big monitor: on a 1280 screen the canvas is 1280-68-384-384 = 444, so Phone, not Tablet.
    expect(initialUi(1280, { left: 600, right: 600 }).viewports.current.width).toBe(390)
    expect(clampPanel(600, 1000, 248)).toBe(300)
  })
  it('falls back to the defaults for malformed saved widths', () => {
    for (const bad of [null, undefined, 'x', [], { left: 'wide', right: NaN }, { left: {}, right: null }]) {
      expect(initialUi(1440, bad)).toMatchObject({ leftSideBarWidth: 248, rightSideBarWidth: 264 })
    }
  })
})
