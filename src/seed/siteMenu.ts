import { getPayload } from 'payload'
import config from '@payload-config'
import { emptyTree, validateMenuTree, type CardRef, type Column } from '@/lib/site/menuTree'

// Seeds the site menu from the old Navigation "primary" list. Never overwrites a non-empty tree.
const payload = await getPayload({ config })
const ctx = { overrideAccess: true, depth: 0, limit: 0, pagination: false as const }

const current = await payload.findGlobal({ slug: 'siteMenu', overrideAccess: true, depth: 0 })
const existing = validateMenuTree(current?.tree ?? emptyTree)
if (existing.ok && (existing.tree.columns.length > 0 || existing.tree.quickLinks.length > 0)) {
  console.log('Site menu already has a tree; leaving it alone.')
  process.exit(0)
}

const nav = await payload.findGlobal({ slug: 'navigation', overrideAccess: true, depth: 0 })
const systems = await payload.find({ collection: 'systemPages', ...ctx })
const byRoute = new Map(systems.docs.map((s) => [s.route, s]))

const columns: Column[] = []
for (const [i, item] of (nav.primary ?? []).entries()) {
  const href = item.href.trim()
  const sys = byRoute.get(href)
  let page: CardRef
  if (sys) {
    await payload.update({ collection: 'systemPages', id: sys.id, data: { state: 'inMenu' }, overrideAccess: true })
    page = { kind: 'system', id: sys.id }
  } else {
    const link = await payload.create({
      collection: 'menuLinks', overrideAccess: true,
      data: { label: item.label, href, state: 'inMenu', newTab: href.startsWith('http') },
    })
    page = { kind: 'link', id: link.id }
  }
  columns.push({ id: `col-${i + 1}`, label: item.label, page, loose: [], groups: [] })
}

const v = validateMenuTree({ columns, quickLinks: [] })
if (!v.ok) throw new Error(v.error)
await payload.updateGlobal({ slug: 'siteMenu', data: { tree: v.tree }, overrideAccess: true })
console.log(`Site menu seeded with ${columns.length} columns: ${columns.map((c) => `${c.label} (${c.page?.kind})`).join(', ')}`)
process.exit(0)
