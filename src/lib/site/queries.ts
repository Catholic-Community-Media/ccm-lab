import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload, type Payload } from 'payload'
import config from '@payload-config'
import { buildAliasMap } from './aliasMap'
import { emptyTree, refKey, validateMenuTree, type MenuTree, type RefKind } from './menuTree'
import { buildPublicMenu, type PublicMenu, type RefInfo } from './publicMenu'
import { buildSideNav, type SideNav } from './sideNav'
import { linkInfo, pageInfo, systemInfo } from './refInfo'

const all = { overrideAccess: true, depth: 0, limit: 0, pagination: false as const }

async function loadTree(payload: Payload): Promise<{ tree: MenuTree; version: string }> {
  const g = await payload.findGlobal({ slug: 'siteMenu', overrideAccess: true, depth: 0 })
  const r = validateMenuTree(g?.tree ?? emptyTree)
  return { tree: r.ok ? r.tree : emptyTree, version: g?.updatedAt ?? 'new' }
}

/** Tree + label/href lookup for every page, link and system page (published page versions only). */
async function loadPublicInfo(payload: Payload): Promise<{ tree: MenuTree; info: Map<string, RefInfo> }> {
  const [{ tree }, pages, links, systems] = await Promise.all([
    loadTree(payload),
    payload.find({ collection: 'pages', draft: false, ...all }),
    payload.find({ collection: 'menuLinks', ...all }),
    payload.find({ collection: 'systemPages', ...all }),
  ])
  const info = new Map<string, RefInfo>()
  // Published versions only; secure pages are listed by their friendly href.
  for (const p of pages.docs) if (p._status === 'published') info.set(`page:${p.id}`, pageInfo(p))
  for (const l of links.docs) info.set(`link:${l.id}`, linkInfo(l))
  for (const s of systems.docs) info.set(`system:${s.id}`, systemInfo(s))
  return { tree, info }
}

export const getPublicMenu = unstable_cache(
  async (): Promise<PublicMenu> => {
    const { tree, info } = await loadPublicInfo(await getPayload({ config }))
    return buildPublicMenu(tree, (k) => info.get(k))
  },
  ['public-menu-v2'], // bump when PublicMenu's shape changes, so stale cache entries can't reach the new code
  { tags: ['site-menu'], revalidate: 3600 },
)

/** Side navigation for a page ('page:<id>'); the pageKey argument is part of the cache key. */
export const getSideNavFor = unstable_cache(
  async (pageKey: string): Promise<SideNav | null> => {
    const { tree, info } = await loadPublicInfo(await getPayload({ config }))
    return buildSideNav(tree, (k) => info.get(k), pageKey)
  },
  ['side-nav-v1'],
  { tags: ['site-menu'], revalidate: 3600 },
)

export const getAliasMap = unstable_cache(
  async (): Promise<Record<string, string>> => {
    const payload = await getPayload({ config })
    const [pages, systems] = await Promise.all([
      payload.find({ collection: 'pages', draft: false, ...all }),
      payload.find({ collection: 'systemPages', ...all }),
    ])
    const rows = [
      ...pages.docs
        .filter((p) => p._status === 'published' && p.state !== 'off' && p.url)
        .map((p) => ({ aliases: (p.aliases ?? []).map((a) => a.path), target: `/${p.url}` })),
      ...systems.docs.map((s) => ({ aliases: (s.aliases ?? []).map((a) => a.path), target: s.route })),
    ]
    return buildAliasMap(rows)
  },
  ['alias-map'],
  { tags: ['aliases'], revalidate: 3600 },
)

/** Published, non-off page by url (secure pages included; the caller gates them). */
export const getPageByUrl = unstable_cache(
  async (url: string) => {
    const payload = await getPayload({ config })
    const res = await payload.find({
      collection: 'pages', draft: false, overrideAccess: true, depth: 1, limit: 1,
      where: { and: [{ url: { equals: url } }, { _status: { equals: 'published' } }, { state: { not_equals: 'off' } }] },
    })
    return res.docs[0] ?? null
  },
  ['page-by-url'],
  { tags: ['pages'], revalidate: 3600 },
)

export type BoardItem = {
  key: string; kind: RefKind; id: number | string; label: string; href: string
  state: RefInfo['state']; secure?: boolean; source?: 'fixed' | 'show'
}
export type BoardData = { tree: MenuTree; version: string; pages: BoardItem[]; links: BoardItem[]; systemPages: BoardItem[] }

/** Admin board data: uncached, includes drafts' latest version. */
export async function getBoardData(): Promise<BoardData> {
  const payload = await getPayload({ config })
  const [{ tree, version }, pages, links, systems] = await Promise.all([
    loadTree(payload),
    payload.find({ collection: 'pages', draft: true, ...all }),
    payload.find({ collection: 'menuLinks', ...all }),
    payload.find({ collection: 'systemPages', ...all }),
  ])
  const item = (kind: RefKind, id: number | string, i: RefInfo, extra: Partial<BoardItem> = {}): BoardItem => ({
    key: refKey({ kind, id }), kind, id, label: i.label, href: i.href, state: i.state, ...extra,
  })
  return {
    tree,
    version,
    pages: pages.docs.map((p) => item('page', p.id, pageInfo(p), { secure: p.kind === 'secure' })),
    links: links.docs.map((l) => item('link', l.id, linkInfo(l))),
    systemPages: systems.docs.map((s) => item('system', s.id, systemInfo(s), { source: s.source === 'show' ? 'show' : 'fixed' })),
  }
}
