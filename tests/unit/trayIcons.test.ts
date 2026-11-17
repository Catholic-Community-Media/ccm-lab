import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { buildBlocksConfig } from '@/blocks/config'
import { BLOCK_TYPES } from '@/lib/blocks/schema'
import { TRAY_ICONS, TRAY_LABELS, TrayItem } from '@/blocks/trayIcons'

describe('picture tray', () => {
  it('has a sketch and a matching label for every module the editor offers', () => {
    const c = buildBlocksConfig({ role: 'admin' })
    for (const [type, comp] of Object.entries(c.components)) {
      expect(TRAY_ICONS[type], `${type} sketch`).toBeDefined()
      expect(TRAY_LABELS[type], `${type} label`).toBe(comp.label)
    }
  })
  it('renders one decorative (aria-hidden) sketch above Puck’s own item, found by type or by label (drag preview)', () => {
    for (const name of ['Columns', 'Text + image']) {
      const html = renderToStaticMarkup(TrayItem({ name, children: createElement('b', null, 'PUCK ITEM') }))
      expect(html).toMatch(/^<div class="pe-tile"><svg class="pe-tile__art"[^>]*aria-hidden="true"/)
      expect(html).toContain('<b>PUCK ITEM</b>')
      expect(html.match(/<svg/g)).toHaveLength(1)
    }
    expect(renderToStaticMarkup(TrayItem({ name: 'Unknown', children: 'x' }))).not.toContain('<svg')
  })
  it('covers every block type, no more', () => {
    expect(Object.keys(TRAY_ICONS).sort()).toEqual([...BLOCK_TYPES].sort())
    expect(Object.keys(TRAY_LABELS).sort()).toEqual([...BLOCK_TYPES].sort())
  })
})
