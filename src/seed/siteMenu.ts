import { getPayload } from 'payload'
import config from '@payload-config'
import { E2E_FIXTURE_PLAYLIST } from '@/lib/blocks/youtubeFeed'
import { emptyTree, validateMenuTree, type CardRef, type Column } from '@/lib/site/menuTree'

// SEED_E2E=1 builds the fixed test board the e2e suite relies on (dev/test DB only; it overwrites the tree).
// Upserts by url / href / route, so re-running is safe.
async function seedE2E() {
  const lexical = (text: string) => ({
    root: {
      type: 'root', format: '', indent: 0, version: 1, direction: 'ltr',
      children: [{
        type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr',
        children: [{ type: 'text', text, format: 0, detail: 0, mode: 'normal', style: '', version: 1 }],
      }],
    },
  })
  async function upsertPage(data: Record<string, unknown> & { url: string }) {
    const found = await payload.find({ collection: 'pages', where: { url: { equals: data.url } }, draft: true, ...ctx })
    const full = { kind: 'page', _status: 'published', ...data } as never
    return found.docs[0]
      ? payload.update({ collection: 'pages', id: found.docs[0].id, data: full, overrideAccess: true })
      : payload.create({ collection: 'pages', data: full, overrideAccess: true })
  }
  const story = await upsertPage({
    menuLabel: 'Our Story', name: 'Our Story', url: 'our-story', state: 'inMenu',
    content: lexical('We began in 1999.'),
    layout: {
      root: { props: {} }, zones: {},
      content: [
        { type: 'Text', props: { id: 't1', text: '<p>We began in 1999.</p>', width: 'normal' } },
        { type: 'Buttons', props: { id: 'b1', items: [{ label: 'Listen live', href: '/listen', style: 'primary' }], width: 'normal' } },
        { type: 'People', props: { id: 'p1', section: null, title: '', showHeadings: true, width: 'normal' } },
        { type: 'LatestVideos', props: { id: 'lv1', url: `https://www.youtube.com/playlist?list=${E2E_FIXTURE_PLAYLIST}`, title: 'Latest videos', count: 3, width: 'wide' } },
        { type: 'Donate', props: { id: 'd1', formUrl: 'https://www.zeffy.com/en-US/donation-form/test-form', mode: 'button', label: 'Give now', height: 900, width: 'normal' } },
      ],
    },
    aliases: [{ path: 'story' }, { path: 'pages/123/our-story' }], headCode: '<meta name="ccm-test" content="yes">',
  })
  const thanks = await upsertPage({ menuLabel: 'Thank You', name: 'Thank You', url: 'thank-you', state: 'hidden', content: lexical('Thank you for your gift.'),
    layout: { root: { props: {} }, zones: {}, content: [{ type: 'SideNav', props: { id: 's1', width: 'normal' } }] },
  })
  await upsertPage({
    menuLabel: 'Volunteer Info', name: 'Volunteer Info', url: 'volunteer-info', kind: 'secure', state: 'hidden',
    content: lexical('Volunteer schedule and contacts.'), secure: { mode: 'password', password: 'test-pass-volunteer' },
  })
  await upsertPage({
    menuLabel: 'Staff Handbook', name: 'Staff Handbook', url: 'staff-handbook', kind: 'secure', state: 'hidden',
    content: lexical('Staff policies.'), secure: { mode: 'staff', roles: ['admin', 'editor'] },
  })
  await upsertPage({ menuLabel: 'Draft Page', name: 'Draft Page', url: 'draft-page', state: 'off', content: lexical('Not public.') })
  // Footer-only pages (names no other test uses): In menu, Hidden (still shows in the footer) and Off (doesn't).
  const fContact = await upsertPage({ menuLabel: 'Footer Contact', name: 'Footer Contact', url: 'footer-contact', state: 'inMenu', content: lexical('Reach us.') })
  const fPrivacy = await upsertPage({ menuLabel: 'Privacy Notice', name: 'Privacy Notice', url: 'privacy-notice', state: 'hidden', content: lexical('Privacy.') })
  const fDraft = await upsertPage({ menuLabel: 'Footer Draft', name: 'Footer Draft', url: 'footer-draft', state: 'off', content: lexical('Not yet.') })

  const linkData = { label: 'Mass Readings', href: 'https://bible.usccb.org/', state: 'inMenu' as const, newTab: true }
  const foundLink = await payload.find({ collection: 'menuLinks', where: { href: { equals: linkData.href } }, ...ctx })
  const link = foundLink.docs[0]
    ? await payload.update({ collection: 'menuLinks', id: foundLink.docs[0].id, data: linkData, overrideAccess: true })
    : await payload.create({ collection: 'menuLinks', data: linkData, overrideAccess: true })

  const systems = await payload.find({ collection: 'systemPages', ...ctx })
  const sys = (route: string) => {
    const row = systems.docs.find((s) => s.route === route)
    if (!row) throw new Error(`System page ${route} is missing; run: npx payload run src/seed/systemPages.ts (and SEED_E2E=1 ... shows.ts)`)
    return row
  }
  const refs: CardRef[] = []
  for (const route of ['/shows', '/shows/called-to-communion', '/shows/wake-up', '/watch']) {
    const row = sys(route)
    await payload.update({ collection: 'systemPages', id: row.id, data: { state: 'inMenu' }, overrideAccess: true })
    refs.push({ kind: 'system', id: row.id })
  }
  const [shows, ctc, wake, watch] = refs
  const tree = {
    columns: [
      { id: 'about', label: 'About', page: null, loose: [{ kind: 'page', id: story.id, children: [{ kind: 'page', id: thanks.id }] }] as CardRef[], groups: [] },
      {
        id: 'shows', label: 'Shows', page: shows, overviewLabel: 'All shows', loose: [],
        groups: [{ id: 'national', title: 'National', cards: [ctc] }, { id: 'local', title: 'Local', cards: [wake] }],
      },
      { id: 'watch', label: 'Watch', page: watch, loose: [], groups: [] },
    ],
    quickLinks: [{ kind: 'link', id: link.id }] as CardRef[],
    // Footer: an In menu page, a Hidden page (shows in the footer) and an Off page (doesn't).
    footer: [{ id: 'f-policies', heading: 'Policies', cards: [{ kind: 'page', id: fContact.id }, { kind: 'page', id: fPrivacy.id }, { kind: 'page', id: fDraft.id }] as CardRef[] }],
  }
  const v = validateMenuTree(tree)
  if (!v.ok) throw new Error(v.error)
  await payload.updateGlobal({ slug: 'siteMenu', data: { tree: v.tree }, overrideAccess: true })
  console.log('E2E test board seeded: About / Shows / Watch + Quick Links [Mass Readings] + footer [Policies]')
}

// Seeds the site menu from the old Navigation "primary" list. Never overwrites a non-empty tree.
const payload = await getPayload({ config })
const ctx = { overrideAccess: true, depth: 0, limit: 0, pagination: false as const }

if (process.env.SEED_E2E === '1') {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run: SEED_E2E=1 overwrites the site menu and creates test pages, and must never run with NODE_ENV=production.')
    process.exit(1)
  }
  await seedE2E()
  process.exit(0)
}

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
