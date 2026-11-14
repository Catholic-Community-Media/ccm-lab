export type RefKind = 'page' | 'link' | 'system'
export type CardRef = { kind: RefKind; id: number | string; children?: CardRef[] } // children only for kind 'page'
export type Group = { id: string; title: string; cards: CardRef[] }
export type Column = { id: string; label: string; page: CardRef | null; overviewLabel?: string; loose: CardRef[]; groups: Group[] }
export type MenuTree = { columns: Column[]; quickLinks: CardRef[] }

export const emptyTree: MenuTree = { columns: [], quickLinks: [] }

const MAX = { columns: 12, groups: 30, cardsPerColumn: 60, children: 20, quickLinks: 12, text: 120 }
const KINDS: readonly string[] = ['page', 'link', 'system']
type Result<T> = { ok: true; value: T } | { ok: false; error: string }
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export function refKey(r: Pick<CardRef, 'kind' | 'id'>): string {
  return `${r.kind}:${r.id}`
}

function parseRef(v: unknown, where: string, opts: { children: 'allow' | 'none' | 'leaf' }): Result<CardRef> {
  if (!isObj(v)) return { ok: false, error: `${where} has an item that isn't a card` }
  if (typeof v.kind !== 'string' || !KINDS.includes(v.kind)) return { ok: false, error: `${where} has a card of an unknown kind` }
  if (typeof v.id !== 'string' && typeof v.id !== 'number') return { ok: false, error: `${where} has a card without an id` }
  const ref: CardRef = { kind: v.kind as RefKind, id: v.id }
  if (v.children !== undefined) {
    if (opts.children === 'none') return { ok: false, error: `${where} can't have child pages` }
    if (ref.kind !== 'page') return { ok: false, error: `${where}: only pages can have child pages` }
    if (opts.children === 'leaf') return { ok: false, error: `${where}: child pages can't have their own child pages` }
    if (!Array.isArray(v.children)) return { ok: false, error: `${where} has invalid child pages` }
    if (v.children.length > MAX.children) return { ok: false, error: `A page can have at most ${MAX.children} child pages` }
    const kids: CardRef[] = []
    for (const c of v.children) {
      const r = parseRef(c, `${where} child pages`, { children: 'leaf' })
      if (!r.ok) return r
      kids.push(r.value)
    }
    ref.children = kids
  }
  return { ok: true, value: ref }
}

function parseRefs(v: unknown, where: string, children: 'allow' | 'none'): Result<CardRef[]> {
  if (!Array.isArray(v)) return { ok: false, error: `${where} is missing its list of cards` }
  const out: CardRef[] = []
  for (const item of v) {
    const r = parseRef(item, where, { children })
    if (!r.ok) return r
    out.push(r.value)
  }
  return { ok: true, value: out }
}

export function validateMenuTree(input: unknown): { ok: true; tree: MenuTree } | { ok: false; error: string } {
  const fail = (error: string) => ({ ok: false as const, error })
  if (!isObj(input) || !Array.isArray(input.columns) || !Array.isArray(input.quickLinks)) {
    return fail('The menu needs a list of columns and a list of Quick Links')
  }
  if (input.columns.length > MAX.columns) return fail(`The menu can have at most ${MAX.columns} columns`)
  if (input.quickLinks.length > MAX.quickLinks) return fail(`Quick Links can have at most ${MAX.quickLinks} cards`)
  const columns: Column[] = []
  for (const [i, c] of input.columns.entries()) {
    const where = `Column ${i + 1}`
    if (!isObj(c)) return fail(`${where} is invalid`)
    if (typeof c.id !== 'string' || !c.id) return fail(`${where} needs an id`)
    if (typeof c.label !== 'string') return fail(`${where} needs a label`)
    if (c.id.length > MAX.text || c.label.length > MAX.text) return fail(`${where}'s id and label can be at most ${MAX.text} characters`)
    if (typeof c.overviewLabel === 'string' && c.overviewLabel.length > MAX.text) return fail(`${where}'s overview label can be at most ${MAX.text} characters`)
    let page: CardRef | null = null
    if (c.page != null) {
      const r = parseRef(c.page, `${where}'s page`, { children: 'none' })
      if (!r.ok) return fail(r.error)
      page = r.value
    }
    const loose = parseRefs(c.loose, where, 'allow')
    if (!loose.ok) return fail(loose.error)
    if (!Array.isArray(c.groups)) return fail(`${where} is missing its groups`)
    if (c.groups.length > MAX.groups) return fail(`A column can have at most ${MAX.groups} groups`)
    const groups: Group[] = []
    for (const g of c.groups) {
      if (!isObj(g) || typeof g.id !== 'string' || typeof g.title !== 'string') return fail(`${where} has an invalid group`)
      if (g.id.length > MAX.text || g.title.length > MAX.text) return fail(`${where}'s group ids and titles can be at most ${MAX.text} characters`)
      const cards = parseRefs(g.cards, `${where}, group "${g.title}"`, 'allow')
      if (!cards.ok) return fail(cards.error)
      groups.push({ id: g.id, title: g.title, cards: cards.value })
    }
    const cardCount = [...loose.value, ...groups.flatMap((g) => g.cards)].reduce((n, r) => n + 1 + (r.children?.length ?? 0), 0)
    if (cardCount > MAX.cardsPerColumn) return fail(`A column can have at most ${MAX.cardsPerColumn} cards`)
    const col: Column = { id: c.id, label: c.label, page, loose: loose.value, groups }
    if (typeof c.overviewLabel === 'string') col.overviewLabel = c.overviewLabel
    columns.push(col)
  }
  const quick = parseRefs(input.quickLinks, 'Quick Links', 'none')
  if (!quick.ok) return fail(quick.error)
  const tree: MenuTree = { columns, quickLinks: quick.value }

  const seen = new Set<string>()
  for (const r of collectRefs({ columns, quickLinks: [] })) {
    const k = refKey(r)
    if (seen.has(k)) return fail(`A card is used twice in the menu (${k})`)
    seen.add(k)
  }
  const q = new Set<string>()
  for (const r of quick.value) {
    const k = refKey(r)
    if (q.has(k)) return fail(`A card is used twice in Quick Links (${k})`)
    q.add(k)
  }
  const colIds = new Set<string>()
  const groupIds = new Set<string>()
  for (const c of columns) {
    if (colIds.has(c.id)) return fail(`Two columns share the id "${c.id}"`)
    colIds.add(c.id)
    for (const g of c.groups) {
      if (groupIds.has(g.id)) return fail(`Two groups share the id "${g.id}"`)
      groupIds.add(g.id)
    }
  }
  return { ok: true, tree }
}

function flatten(r: CardRef): CardRef[] {
  return [r, ...(r.children ?? []).flatMap(flatten)]
}

export function collectRefs(tree: MenuTree): CardRef[] {
  const out: CardRef[] = []
  for (const c of tree.columns) {
    if (c.page) out.push(...flatten(c.page))
    for (const r of c.loose) out.push(...flatten(r))
    for (const g of c.groups) for (const r of g.cards) out.push(...flatten(r))
  }
  for (const r of tree.quickLinks) out.push(...flatten(r))
  return out
}

/** Removes a ref everywhere; a removed page takes its children with it. */
export function removeRef(tree: MenuTree, key: string): MenuTree {
  const keep = (r: CardRef) => refKey(r) !== key
  const clean = (r: CardRef): CardRef => (r.children ? { ...r, children: r.children.filter(keep) } : r)
  const list = (rs: CardRef[]) => rs.filter(keep).map(clean)
  return {
    columns: tree.columns.map((c) => ({
      ...c,
      page: c.page && keep(c.page) ? clean(c.page) : null,
      loose: list(c.loose),
      groups: c.groups.map((g) => ({ ...g, cards: list(g.cards) })),
    })),
    quickLinks: list(tree.quickLinks),
  }
}
