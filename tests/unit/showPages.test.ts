import { describe, expect, it } from 'vitest'
import { buildShowRows } from '@/lib/staff/showPages'

const NOW = Date.parse('2026-11-16T18:00:00.000Z')

describe('buildShowRows', () => {
  it('lists shows A–Z with artwork, extras status, last edit and an Edit page link', () => {
    const rows = buildShowRows(
      [
        { id: 2, name: 'Wake Up!', slug: 'wake-up', artwork: { url: '/a.jpg', sizes: { thumb: { url: '/a-thumb.jpg' } } } },
        { id: 1, name: 'Called to Communion', slug: 'called', artwork: null, artworkUrl: 'https://feed/art.jpg' },
        { id: 3, name: 'Bare', slug: 'bare' },
      ],
      [{ show: 2, layout: { root: { props: {} }, content: [{ type: 'Text', props: { id: 'x' } }] } }, { show: { id: 3 }, layout: { root: { props: {} }, content: [] } }],
      new Map([['show:2', { at: '2026-11-16T16:00:00.000Z', by: 'Andy' }]]),
      NOW,
    )
    expect(rows.map((r) => [r.name, r.artwork, r.status, r.edited, r.href])).toEqual([
      ['Bare', null, 'Empty', '', '/admin/page-editor?show=3&from=shows'],
      ['Called to Communion', 'https://feed/art.jpg', 'Empty', '', '/admin/page-editor?show=1&from=shows'],
      ['Wake Up!', '/a-thumb.jpg', 'Has extras', 'edited 2 h ago by Andy', '/admin/page-editor?show=2&from=shows'],
    ])
  })
})
