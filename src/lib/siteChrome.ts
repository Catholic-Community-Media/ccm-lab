import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { normalizeSiteChrome, SITE_CHROME_TAG } from './siteChromeModel'

export * from './siteChromeModel'

export const getSiteChrome = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const [settings, navigation] = await Promise.all([
      payload.findGlobal({ slug: 'siteSettings' }),
      payload.findGlobal({ slug: 'navigation' }),
    ])
    return normalizeSiteChrome(settings, navigation)
  },
  ['site-chrome'],
  { tags: [SITE_CHROME_TAG], revalidate: 3600 },
)
