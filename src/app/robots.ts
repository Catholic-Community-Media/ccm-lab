import type { MetadataRoute } from 'next'

// Production robots.txt. Non-public hosts (the lab) get a disallow-all answer from src/proxy.ts instead.
export default function robots(): MetadataRoute.Robots {
  const site = (process.env.SITE_URL || 'https://catholiccommunityradio.org').replace(/\/+$/, '')
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/secure/', '/popout', '/pledge/shoutout'] }], sitemap: `${site}/sitemap.xml` }
}
