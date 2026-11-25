import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ShowHeaderBand } from '@/components/admin/pageEditor/ShowHeaderBand'
import type { ShowHeaderPreview } from '@/lib/shows/headerPreview'

const h: ShowHeaderPreview = { style: 'local', kicker: 'Local program', title: 'Wake Up!', hosts: 'Jen & Ryan', description: null, banner: '/b.jpg', player: { src: 'https://www.youtube-nocookie.com/embed/videoseries?list=PL1&autoplay=1', title: 'Wake Up! playlist', label: 'Watch Wake Up!', poster: ['https://i.ytimg.com/vi/aaaaaaaaaaa/maxresdefault.jpg'] }, warning: null, editHref: '/admin/collections/shows/1' }

describe('ShowHeaderBand', () => {
  it('shows the header read-only with a link out of the editor to the show form', () => {
    const html = renderToStaticMarkup(createElement(ShowHeaderBand, { h }))
    expect(html).toContain('aria-label="Show header"')
    expect(html).toContain('src="/b.jpg"')
    expect(html).toMatch(/<button[^>]*embed__facade--still/)
    expect(html).toContain('src="https://i.ytimg.com/vi/aaaaaaaaaaa/maxresdefault.jpg"')
    expect(html).toContain('Watch Wake Up!')
    expect(html).toMatch(/<a[^>]*href="\/admin\/collections\/shows\/1"[^>]*target="_top"[^>]*>Edit header &amp; show details<\/a>/)
    expect(html).toContain('This header comes from the show’s settings')
  })
  it('puts a missing-ID warning in the bar', () => {
    expect(renderToStaticMarkup(createElement(ShowHeaderBand, { h: { ...h, player: null, warning: 'Hero player is Lightcast, but the Lightcast VOD ID is empty.' } }))).toContain('Lightcast VOD ID is empty')
  })
})
