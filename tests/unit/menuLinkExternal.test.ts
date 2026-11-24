import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MenuLink } from '@/app/(frontend)/chrome/MenuLink'
import { ChromeLink } from '@/app/(frontend)/chrome/ChromeLink'

describe('off-site icon', () => {
  it('MenuLink: external gets the icon and the new-tab note; internal does not', () => {
    const ext = renderToStaticMarkup(createElement(MenuLink, { item: { href: 'https://ewtn.com', external: true, newTab: true } } as never, 'EWTN'))
    expect(ext).toContain('ext-icon')
    expect(ext).toContain('(opens in a new tab)')
    const int = renderToStaticMarkup(createElement(MenuLink, { item: { href: '/shows', external: false, newTab: false } } as never, 'Shows'))
    expect(int).not.toContain('ext-icon')
  })
  it('ChromeLink: external gets the icon and note; noExtIcon skips the icon', () => {
    const l = { label: 'WPYR', href: 'https://publicfiles.fcc.gov/am-profile/wpyr', external: true }
    const html = renderToStaticMarkup(createElement(ChromeLink, { link: l }))
    expect(html).toContain('ext-icon')
    expect(html).toContain('(opens in a new tab)')
    expect(renderToStaticMarkup(createElement(ChromeLink, { link: l, noExtIcon: true }))).not.toContain('ext-icon')
  })
})
