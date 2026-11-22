// News sections + partner feeds (Plan 12). Idempotent: sections by slug, feeds by URL; never overwrites staff edits.
// Run on the host: npx payload run src/seed/news.ts
import { getPayload } from 'payload'
import config from '@payload-config'

const payload = await getPayload({ config })
const SECTIONS = [
  { name: 'From Catholic Community Media', slug: 'from-ccm', order: 0, fixed: true }, { name: 'Baton Rouge', slug: 'baton-rouge', order: 1 },
  { name: 'Gulf Coast', slug: 'gulf-coast', order: 2 }, { name: 'Vatican & World', slug: 'vatican-world', order: 3 },
  { name: 'U.S. Church', slug: 'us-church', order: 4 }, { name: 'Faith & Ideas', slug: 'faith-ideas', order: 5 },
]
const FEEDS = [
  { name: 'Diocese of Baton Rouge', url: 'https://diobr.org/newsRSS?page=1', section: 'baton-rouge' },
  { name: 'Gulf Pine Catholic', url: 'https://gulfpinecatholic.com/feed', section: 'gulf-coast', includeCategories: 'Local, Headlines' },
  { name: 'EWTN News', url: 'https://www.ewtnnews.com/rss', section: 'vatican-world' },
  { name: 'Vatican News', url: 'https://www.vaticannews.va/en.rss.xml', section: 'vatican-world' },
  { name: 'USCCB', url: 'https://www.usccb.org/news.rss', section: 'us-church' },
  { name: 'National Catholic Register', url: 'https://feeds.feedburner.com/NCRegisterDailyBlog', section: 'us-church' },
  { name: 'Church Life Journal', url: 'https://churchlifejournal.nd.edu/articles.atom', section: 'faith-ideas' },
  { name: 'Catholic Answers Magazine', url: 'https://www.catholic.com/feeds/magazine/rss', section: 'faith-ideas' },
  { name: 'Franciscan Media', url: 'https://www.franciscanmedia.org/feed/', section: 'faith-ideas' },
]
const ids: Record<string, number> = {}
for (const s of SECTIONS) {
  const found = await payload.find({ collection: 'newsSections', where: { slug: { equals: s.slug } }, limit: 1, depth: 0, overrideAccess: true })
  ids[s.slug] = (found.docs[0]?.id as number | undefined) ?? ((await payload.create({ collection: 'newsSections', data: s, overrideAccess: true })).id as number)
}
let added = 0
for (const f of FEEDS) {
  const found = await payload.find({ collection: 'newsFeeds', where: { url: { equals: f.url } }, limit: 1, depth: 0, overrideAccess: true })
  if (found.docs[0]) continue
  await payload.create({ collection: 'newsFeeds', overrideAccess: true, data: { ...f, section: ids[f.section], enabled: true } })
  added++
}
console.log(`News: ${SECTIONS.length} sections ensured, ${added} of ${FEEDS.length} feeds added.`)
process.exit(0)
