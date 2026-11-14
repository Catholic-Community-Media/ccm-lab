import { describe, expect, it } from 'vitest'
import { matchFooterLink, sitePath } from '@/lib/site/footerSeed'

const ctx = {
  systems: [{ id: 1, route: '/', aliases: [] }, { id: 2, route: '/listen', aliases: [] }, { id: 9, route: '/staff', aliases: [] }],
  pages: [{ id: 5, url: 'our-mission', aliases: ['about-us'] }, { id: 6, url: 'contact', aliases: [] }],
  links: [{ id: 30, href: 'https://eepurl.com/iibh1L' }],
}

describe('sitePath', () => {
  it('turns our own and eCatholic URLs into paths; other sites are not ours', () => {
    expect(sitePath('/listen')).toBe('listen')
    expect(sitePath('/')).toBe('')
    expect(sitePath('https://catholiccommunityradio.org/About-Us/')).toBe('about-us')
    expect(sitePath('https://www.catholiccommunityradio.org/contact')).toBe('contact')
    expect(sitePath('https://eepurl.com/x')).toBeNull()
    expect(sitePath('mailto:info@example.org')).toBeNull()
  })
})

describe('matchFooterLink', () => {
  it('matches built-in pages, page URLs and eCatholic aliases', () => {
    expect(matchFooterLink('/listen', ctx)).toEqual({ kind: 'system', id: 2 })
    expect(matchFooterLink('/', ctx)).toEqual({ kind: 'system', id: 1 })
    expect(matchFooterLink('https://catholiccommunityradio.org/about-us', ctx)).toEqual({ kind: 'page', id: 5 })
    expect(matchFooterLink('/contact', ctx)).toEqual({ kind: 'page', id: 6 })
  })
  it('matches an existing Link card by address, ignoring http vs https', () => {
    expect(matchFooterLink('http://eepurl.com/iibh1L', ctx)).toEqual({ kind: 'link', id: 30 })
  })
  it('returns null when nothing matches (a new Link card is needed)', () => {
    expect(matchFooterLink('https://catholiccommunityradio.org/donate', ctx)).toBeNull()
    expect(matchFooterLink('https://example.org/', ctx)).toBeNull()
  })
})
