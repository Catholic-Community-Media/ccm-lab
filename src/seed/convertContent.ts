import { getPayload } from 'payload'
import config from '@payload-config'
import { lexicalToLayout } from '@/lib/blocks/fromLexical'

// One-time, safe to re-run: pages that have old rich-text Content but no layout get a layout with one Text module.
// Keeps each page's status: published pages are re-published with the layout, drafts stay drafts.
const payload = await getPayload({ config })
const pages = await payload.find({ collection: 'pages', draft: true, overrideAccess: true, depth: 0, limit: 0, pagination: false })
let converted = 0
for (const p of pages.docs) {
  if (p.layout) continue
  const layout = lexicalToLayout(p.content)
  if (!layout) continue
  const publish = p._status === 'published'
  await payload.update({ collection: 'pages', id: p.id, data: { layout, _status: publish ? 'published' : 'draft' } as never, draft: !publish, overrideAccess: true })
  converted++
}
console.log(`Content converted: ${converted} of ${pages.docs.length} pages`)
process.exit(0)
