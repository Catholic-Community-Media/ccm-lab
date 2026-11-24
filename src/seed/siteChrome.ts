import { getPayload } from 'payload'
import config from '@payload-config'
import { textToLexical } from '@/lib/richText/textToLexical'

const ECATHOLIC = 'https://catholiccommunityradio.org'

const payload = await getPayload({ config })

await payload.updateGlobal({
  slug: 'siteSettings',
  data: {
    orgName: 'Catholic Community Media',
    legalName: 'Catholic Community Radio',
    quickListenHref: '/listen',
    quickWatchHref: '/watch',
    quickGiveHref: `${ECATHOLIC}/donate`,
    appIosUrl: 'https://apps.apple.com/us/app/catholic-community-radio/id1218829801',
    appAndroidUrl: 'https://play.google.com/store/apps/details?id=com.lightcast.catholiccommunitymedia',
    appRokuUrl:
      'https://channelstore.roku.com/en-ca/details/2bc34dde3ec5da38831fe19b6042fee9:74a87143c299b37684a5f97ba428cdf9/catholic-community-media',
    appFireTvUrl: 'https://www.amazon.com/gp/product/B0CR32YBM1',
    socials: [
      { platform: 'facebook', url: 'https://www.facebook.com/catholiccommunitymedia' },
      { platform: 'instagram', url: 'http://instagram.com/catholiccommunitymedia' },
      { platform: 'x', url: 'https://www.twitter.com/LACatholicMedia' },
      { platform: 'youtube', url: 'https://www.youtube.com/channel/UCEVPi5wlU0mjK7GyXcrUs9A' },
      { platform: 'email', url: 'mailto:info@catholiccommunityradio.org' },
    ],
    contactEmail: 'info@catholiccommunityradio.org',
    contactPhone: '(225) 448-3754',
    contactAddress: '11924 Sunray Avenue\nBaton Rouge, LA 70816',
    footerMission: textToLexical(
      'Catholic Community Media is a 501(c)(3) media apostolate operating within the Archdiocese of New Orleans, the Diocese of Baton Rouge, and the Diocese of Houma-Thibodaux. We are dedicated to bringing the Gospel of Jesus Christ to terrestrial broadcasting and the digital continent.',
    ),
    nonprofitNote: textToLexical('Catholic Community Radio is a 501(c)(3) nonprofit organization. Gifts are tax-deductible to the extent allowed by law.'),
    ein: '16-1769732',
    fccPublicFiles: [
      { label: 'WPYR', href: 'https://publicfiles.fcc.gov/am-profile/wpyr' },
      { label: 'WQNO', href: 'https://publicfiles.fcc.gov/am-profile/wqno' },
    ],
    legalLinks: [{ label: 'Terms of Use', href: '/terms' }],
  },
})

// Pages not built yet link to the current eCatholic site.
await payload.updateGlobal({
  slug: 'navigation',
  data: {
    primary: [
      { label: 'Home', href: '/' },
      { label: 'Listen', href: '/listen' },
      { label: 'Watch', href: '/watch' },
      { label: 'Shows', href: '/shows' },
      { label: 'Schedule', href: '/schedule' },
      { label: 'Events', href: `${ECATHOLIC}/calendar` },
      { label: 'About', href: `${ECATHOLIC}/about-us` },
      { label: 'Ambassadors', href: `${ECATHOLIC}/ambassador-1` },
    ],
    footerColumns: [
      {
        heading: 'Listen & watch',
        links: [
          { label: 'Listen Live', href: '/listen' },
          { label: 'Watch', href: '/watch' },
          { label: 'Shows', href: '/shows' },
      { label: 'Schedule', href: '/schedule' },
        ],
      },
      {
        heading: 'Get involved',
        links: [
          { label: 'Give', href: `${ECATHOLIC}/donate` },
          { label: 'Become an Ambassador', href: `${ECATHOLIC}/ambassador-1` },
          { label: 'Newsletter', href: 'http://eepurl.com/iibh1L' },
        ],
      },
      {
        heading: 'About',
        links: [
          { label: 'About us', href: `${ECATHOLIC}/about-us` },
          { label: 'Staff', href: '/staff' },
          { label: 'Contact', href: `${ECATHOLIC}/contact-us` },
        ],
      },
    ],
  },
})

console.log('Site chrome seeded')
process.exit(0)
