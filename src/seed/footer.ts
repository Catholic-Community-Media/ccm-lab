import { getPayload } from 'payload'
import config from '@payload-config'
import { matchFooterLink } from '@/lib/site/footerSeed'
import { emptyTree, refKey, validateMenuTree, type CardRef, type FooterColumn } from '@/lib/site/menuTree'

// One-time: builds the board's footer from the old Navigation footer columns. Never touches a footer that has columns.
// Each old link becomes a built-in page, a page (by URL or eCatholic alias), an existing Link card, or a new Link card.
const payload = await getPayload({ config })
const ctx = { overrideAccess: true, depth: 0, limit: 0, pagination: false as const }

const current = await payload.findGlobal({ slug: 'siteMenu', overrideAccess: true, depth: 0 })
const parsed = validateMenuTree(current?.tree ?? emptyTree)
if (!parsed.ok) throw new Error(`The saved menu is invalid: ${parsed.error}`)
const tree = parsed.tree
if (tree.footer.length > 0) {
  console.log('Footer already has columns; nothing to do.')
  process.exit(0)
}

const nav = await payload.findGlobal({ slug: 'navigation', overrideAccess: true, depth: 0 })
const [systems, pages, links] = await Promise.all([
  payload.find({ collection: 'systemPages', ...ctx }),
  payload.find({ collection: 'pages', draft: true, ...ctx }),
  payload.find({ collection: 'menuLinks', ...ctx }),
])
const match = {
  systems: systems.docs.map((s) => ({ id: s.id, route: s.route, aliases: (s.aliases ?? []).map((a) => a.path) })),
  pages: pages.docs.map((p) => ({ id: p.id, url: p.url ?? null, aliases: (p.aliases ?? []).map((a) => a.path) })),
  links: links.docs.map((l) => ({ id: l.id, href: l.href })),
}

const footer: FooterColumn[] = []
const used = new Set<string>()
let created = 0
for (const [i, col] of (nav?.footerColumns ?? []).slice(0, 4).entries()) {
  const cards: CardRef[] = []
  for (const l of (col.links ?? []).slice(0, 12)) {
    if (!l.label?.trim() || !l.href?.trim()) continue
    let ref = matchFooterLink(l.href, match)
    if (!ref) {
      const href = l.href.trim().replace(/^http:\/\//i, 'https://')
      const doc = await payload.create({ collection: 'menuLinks', data: { label: l.label.trim(), href, state: 'inMenu', newTab: !href.startsWith('/') }, overrideAccess: true })
      match.links.push({ id: doc.id, href })
      ref = { kind: 'link', id: doc.id }
      created++
    }
    if (used.has(refKey(ref))) continue
    used.add(refKey(ref))
    cards.push(ref)
  }
  footer.push({ id: `foot-seed-${i + 1}`, heading: col.heading?.trim() || `Column ${i + 1}`, cards })
}

const v = validateMenuTree({ ...tree, footer })
if (!v.ok) throw new Error(v.error)
await payload.updateGlobal({ slug: 'siteMenu', data: { tree: v.tree }, overrideAccess: true })
console.log(`Footer built: ${footer.length} columns, ${footer.reduce((n, f) => n + f.cards.length, 0)} links (${created} new Link cards)`)
process.exit(0)
