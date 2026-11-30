import { describe, expect, it } from 'vitest'
import { HERO_DEFAULTS, normalizeSiteChrome, withGiveButton } from '@/lib/siteChromeModel'
import { textToLexical } from '@/lib/richText/textToLexical'

describe('normalizeSiteChrome', () => {
  it('applies safe defaults for empty globals', () => {
    const c = normalizeSiteChrome(null, null)
    expect(c.orgName).toBe('Catholic Community Media')
    expect(c.legalName).toBe('Catholic Community Radio')
    expect(c.primary).toEqual([])
    expect(c.quick.listen).toEqual({ label: 'Listen', href: '/listen', external: false })
    expect(c.quick.give.label).toBe('Give')
  })

  it('home hero wording: set fields are trimmed, blank ones fall back to the defaults', () => {
    expect(normalizeSiteChrome(null, null).hero).toEqual(HERO_DEFAULTS)
    const c = normalizeSiteChrome({ heroKicker: '  Live now ', heroHeadline: '   ', heroGiveNote: 'Give through Zeffy' }, null)
    expect(c.hero).toEqual({ kicker: 'Live now', headline: HERO_DEFAULTS.headline, giveNote: 'Give through Zeffy' })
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
      },
    )
    expect(c.primary).toEqual([
      { label: 'Home', href: '/', external: false },
      { label: 'About', href: 'https://catholiccommunityradio.org/about-us', external: true },
    ])
    expect(c.quick.watch.external).toBe(true)
    // Give's target lives in Menu & pages (the Give button); the old Site settings field is ignored.
    expect(c.quick.give).toEqual({ label: 'Give', href: '/donate', external: false })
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
    expect(c.footerMissionHtml).toBe('')
    expect(c.nonprofitHtml).toBe('')
  })
  it('renders the mission and 501(c)(3) statements to sanitized HTML', () => {
    const c = normalizeSiteChrome({ footerMission: textToLexical('We serve.\nDaily.'), nonprofitNote: textToLexical('Gifts are <b>tax</b>-deductible.') }, {})
    expect(c.footerMissionHtml).toBe('<p>We serve.<br />Daily.</p>')
    expect(c.nonprofitHtml).toContain('&lt;b&gt;tax&lt;/b&gt;')
  })
  it('falls back to the old plain footerNote until the mission is set', () => {
    expect(normalizeSiteChrome({ footerNote: 'Old note' }, {}).footerMissionHtml).toBe('<p>Old note</p>')
  })

  it('exposes the affiliate badge only when the upload is populated', () => {
    const media = { url: '/api/media/file/ewtn-white.png', alt: 'We are an EWTN Radio Affiliate', width: 4529, height: 1282 }
    const c = normalizeSiteChrome({ affiliateBadge: media, affiliateHref: 'https://www.ewtn.com/radio' }, null)
    expect(c.affiliate).toEqual({ src: media.url, alt: media.alt, width: 4529, height: 1282, href: 'https://www.ewtn.com/radio' })
    expect(normalizeSiteChrome({ affiliateBadge: 3 }, null).affiliate).toBeNull()
    expect(normalizeSiteChrome({ affiliateBadge: media, affiliateHref: 'javascript:x' }, null).affiliate?.href).toBeUndefined()
  })
})


describe('withGiveButton', () => {
  const c = normalizeSiteChrome(null, null)
  it('Give goes to the Give button’s target from Menu & pages', () => {
    expect(withGiveButton(c, { label: 'Donate', href: '/donate-now', external: false, newTab: false }).quick.give).toEqual({ label: 'Give', href: '/donate-now', external: false })
    expect(withGiveButton(c, { label: 'Zeffy', href: 'https://zeffy.com/x', external: true, newTab: true }).quick.give).toEqual({ label: 'Give', href: 'https://zeffy.com/x', external: true })
  })
  it('falls back to /donate when none is set', () => {
    expect(withGiveButton(c, null).quick.give).toEqual({ label: 'Give', href: '/donate', external: false })
  })
})
