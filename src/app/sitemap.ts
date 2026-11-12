import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'
import config from '@payload-config'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
  const payload = await getPayload({ config })
  const q = { overrideAccess: true, depth: 0, limit: 0, pagination: false as const }
  const [pages, systems] = await Promise.all([
    payload.find({ collection: 'pages', draft: false, where: { and: [{ state: { equals: 'inMenu' } }, { kind: { not_equals: 'secure' } }, { _status: { equals: 'published' } }] }, ...q }),
    payload.find({ collection: 'systemPages', where: { state: { equals: 'inMenu' } }, ...q }),
  ])
  const paths = [...pages.docs.map((p) => `/${p.url}`), ...systems.docs.map((s) => s.route)]
  return [...new Set(paths)].map((p) => ({ url: base + p }))
}
