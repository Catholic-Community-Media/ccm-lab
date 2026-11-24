import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { UpcomingList } from '@/components/events/UpcomingList'

const item = { event: { id: 1, kind: 'ccm', title: 'Rosary Rally', href: '/events/rosary-rally' }, occ: { start: '2026-12-01T18:00:00.000Z', end: '2026-12-01T19:00:00.000Z', allDay: false }, featured: false } as never

describe('UpcomingList', () => {
  it('puts View calendar in the header, not under the list', () => {
    const html = renderToStaticMarkup(createElement(UpcomingList, { items: [item], title: 'Upcoming events' }))
    expect(html).toMatch(/ui-section.*View calendar.*upev__rows/s)
    expect(html).not.toContain('upev__all')
  })
})
