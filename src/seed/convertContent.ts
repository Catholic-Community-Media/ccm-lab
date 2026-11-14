import { getPayload } from 'payload'
import config from '@payload-config'
import { lexicalToLayout, pageLinkHref, unsupportedNodes } from '@/lib/blocks/fromLexical'

// One-time, safe to re-run: pages that have old rich-text Content but no layout get a layout with one Text module.
// Keeps each page's status: published pages are re-published with the layout, drafts stay drafts.
// Pages whose Content has images, tables or embedded blocks are skipped (a Text module would lose them): convert those
// by hand in the page editor. One page failing doesn't stop the others.
const payload = await getPayload({ config })
// depth 1 populates internal links' target pages, so they convert to /<url> (or /secure/<url>).
const pages = await payload.find({ collection: 'pages', draft: true, overrideAccess: true, depth: 1, limit: 0, pagination: false })
const converted: string[] = []
const skipped: string[] = []
const failed: string[] = []
for (const p of pages.docs) {
  if (p.layout) continue
  try {
    const unsupported = unsupportedNodes(p.content)
    if (unsupported.length) {
      skipped.push(`${p.name} (${unsupported.join(', ')})`)
      continue
    }
    const layout = lexicalToLayout(p.content, { internalDocToHref: pageLinkHref })
    if (!layout) continue
    const publish = p._status === 'published'
    await payload.update({ collection: 'pages', id: p.id, data: { layout, _status: publish ? 'published' : 'draft' } as never, draft: !publish, overrideAccess: true, depth: 0 })
    converted.push(p.name)
  } catch (err) {
    failed.push(`${p.name}: ${err instanceof Error ? err.message : String(err)}`)
  }
}
const list = (names: string[]) => (names.length ? `\n  - ${names.join('\n  - ')}` : '')
console.log(`Content conversion (${pages.docs.length} pages):`)
console.log(`converted: ${converted.length}`)
console.log(`skipped: ${skipped.length}${list(skipped)}`)
console.log(`failed: ${failed.length}${list(failed)}`)
process.exit(failed.length ? 1 : 0)
