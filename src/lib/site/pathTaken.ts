import type { Payload } from 'payload'

export type PathRow = { collection: 'pages' | 'systemPages'; id: number | string; url?: string; aliases: string[] }
export type PathOwner = { collection: 'pages' | 'systemPages'; id: number | string; field: 'url' | 'alias' }

export function pathConflict(path: string, rows: PathRow[], self: { collection: PathRow['collection']; id?: number | string }): PathOwner | null {
  for (const r of rows) {
    if (r.collection === self.collection && self.id !== undefined && String(r.id) === String(self.id)) continue
    if (r.url === path) return { collection: r.collection, id: r.id, field: 'url' }
    if (r.aliases.includes(path)) return { collection: r.collection, id: r.id, field: 'alias' }
  }
  return null
}

const aliasList = (a: unknown) => (Array.isArray(a) ? a.map((x: any) => x?.path).filter(Boolean) : []) as string[]

export async function loadPathRows(payload: Payload): Promise<PathRow[]> {
  const [pages, sys] = await Promise.all([
    payload.find({ collection: 'pages', limit: 2000, depth: 0, pagination: false, overrideAccess: true, draft: false }),
    payload.find({ collection: 'systemPages', limit: 2000, depth: 0, pagination: false, overrideAccess: true }),
  ])
  return [
    ...pages.docs.map((p: any) => ({ collection: 'pages' as const, id: p.id, url: p.url, aliases: aliasList(p.aliases) })),
    ...sys.docs.map((s: any) => ({ collection: 'systemPages' as const, id: s.id, aliases: aliasList(s.aliases) })),
  ]
}

export async function findPathOwner(payload: Payload, path: string, self: { collection: PathRow['collection']; id?: number | string }) {
  return pathConflict(path, await loadPathRows(payload), self)
}
