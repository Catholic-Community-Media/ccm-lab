import { describe, expect, it } from 'vitest'
import { normalizeSiteChrome } from '@/lib/siteChromeModel'

describe('normalizeSiteChrome', () => {
  it('applies safe defaults for empty globals', () => {
    const c = normalizeSiteChrome(null, null)
    expect(c.orgName).toBe('Catholic Community Media')
    expect(c.legalName).toBe('Catholic Community Radio')
    expect(c.primary).toEqual([])
    expect(c.quick.listen).toEqual({ label: 'Listen', href: '/listen', external: false })
    expect(c.quick.give.label).toBe('Give')
    expect(c.footerColumns).toEqual([])
  })

  it('marks absolute http(s) links external and drops incomplete rows', () => {
    const c = normalizeSiteChrome(
      { orgName: 'CCM', legalName: 'CCR', quickWatchHref: 'https://catholiccommunity-media.lightcast.com/', quickGiveHref: '/give' },
      {
        primary: [
          { label: 'Home', href: '/' },
          { label: 'About', href: 'https://catholiccommunityradio.org/about-us' },
          { label: '', href: '/nope' },
          { label: 'No href', href: '' },
        ],
        footerColumns: [{ heading: 'Listen', links: [{ label: 'Listen Live', href: '/listen' }, { label: 'x' }] }],
      },
    )
    expect(c.primary).toEqual([
      { label: 'Home', href: '/', external: false },
      { label: 'About', href: 'https://catholiccommunityradio.org/about-us', external: true },
    ])
    expect(c.quick.watch.external).toBe(true)
    expect(c.quick.give).toEqual({ label: 'Give', href: '/give', external: false })
    expect(c.footerColumns[0].links).toEqual([{ label: 'Listen Live', href: '/listen', external: false }])
  })

  it('rejects javascript: and protocol-relative hrefs', () => {
    const c = normalizeSiteChrome(null, { primary: [{ label: 'Bad', href: 'javascript:alert(1)' }, { label: 'Bad2', href: '//evil.example' }] })
    expect(c.primary).toEqual([])
  })

  it('carries EIN, FCC public file and legal links, dropping bad rows', () => {
    const c = normalizeSiteChrome(
      {
        ein: ' 16-1769732 ',
        fccPublicFiles: [
          { label: 'WPYR', href: 'https://publicfiles.fcc.gov/am-profile/wpyr' },
          { label: 'Bad', href: 'javascript:x' },
        ],
        legalLinks: [{ label: 'Terms of Service', href: '' }],
      },
      null,
    )
    expect(c.ein).toBe('16-1769732')
    expect(c.fccPublicFiles).toEqual([{ label: 'WPYR', href: 'https://publicfiles.fcc.gov/am-profile/wpyr', external: true }])
    expect(c.legalLinks).toEqual([])
  })
  it('defaults the new footer fields to empty', () => {
    const c = normalizeSiteChrome(null, null)
    expect(c.ein).toBe('')
    expect(c.fccPublicFiles).toEqual([])
    expect(c.legalLinks).toEqual([])
  })

  it('exposes the affiliate badge only when the upload is populated', () => {
    const media = { url: '/api/media/file/ewtn-white.png', alt: 'We are an EWTN Radio Affiliate', width: 4529, height: 1282 }
    const c = normalizeSiteChrome({ affiliateBadge: media, affiliateHref: 'https://www.ewtn.com/radio' }, null)
    expect(c.affiliate).toEqual({ src: media.url, alt: media.alt, width: 4529, height: 1282, href: 'https://www.ewtn.com/radio' })
    expect(normalizeSiteChrome({ affiliateBadge: 3 }, null).affiliate).toBeNull()
    expect(normalizeSiteChrome({ affiliateBadge: media, affiliateHref: 'javascript:x' }, null).affiliate?.href).toBeUndefined()
  })
})

