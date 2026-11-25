import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AnnouncementBar } from '@/components/announcement/AnnouncementBar'
import type { AnnouncementPublic } from '@/lib/announcement/types'

const a: AnnouncementPublic = { html: '<p>Office closed Friday. <a href="/schedule">Schedule</a></p>', icon: 'calendar', tone: 'urgent', season: null, startsAt: null, endsAt: null, hideDuringPledge: true, key: 'k' }
const now = Date.parse('2026-11-25T15:00:00Z')

describe('AnnouncementBar', () => {
  it('renders the region, icon, text and a dismiss button', () => {
    const html = renderToStaticMarkup(createElement(AnnouncementBar, { initial: a, renderedAt: now }))
    expect(html).toContain('aria-label="Announcement"')
    expect(html).toContain('announce--urgent')
    const svg = html.match(/<svg[^>]*announce__icon[^>]*>/)?.[0] ?? ''
    expect(svg).toContain('aria-hidden="true"')
    expect(html).toContain('Office closed Friday.')
    expect(html).toContain('aria-label="Dismiss announcement"')
  })
  it('renders nothing outside its window or when empty', () => {
    expect(renderToStaticMarkup(createElement(AnnouncementBar, { initial: { ...a, endsAt: '2026-11-25T14:00:00.000Z' }, renderedAt: now }))).toBe('')
    expect(renderToStaticMarkup(createElement(AnnouncementBar, { initial: null, renderedAt: now }))).toBe('')
  })
  it('no icon when None', () => {
    expect(renderToStaticMarkup(createElement(AnnouncementBar, { initial: { ...a, icon: 'none' }, renderedAt: now }))).not.toContain('announce__icon')
  })
  it('liturgical colors paint from the season tokens; gold and white get dark ink', () => {
    const violet = renderToStaticMarkup(createElement(AnnouncementBar, { initial: { ...a, tone: 'season', season: 'violet' }, renderedAt: now }))
    expect(violet).toContain('announce--season')
    expect(violet).toContain('--season-accent:#5b2c8f')
    expect(violet).not.toContain('data-ink')
    expect(renderToStaticMarkup(createElement(AnnouncementBar, { initial: { ...a, tone: 'season', season: 'white' }, renderedAt: now }))).toContain('data-ink="dark"')
    expect(renderToStaticMarkup(createElement(AnnouncementBar, { initial: { ...a, tone: 'gold' }, renderedAt: now }))).toContain('data-ink="dark"')
  })
})
