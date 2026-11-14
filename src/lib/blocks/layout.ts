import { BLOCK_TYPES, RICH_FIELDS } from './schema'

export type LayoutBlock = { type: string; props: { id: string } & Record<string, unknown> }
export type PageLayout = { root: { props?: Record<string, unknown> }; content: LayoutBlock[]; zones?: Record<string, LayoutBlock[]> }

const MAX_BLOCKS = 200
const MAX_BYTES = 500_000
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export const emptyLayout = (): PageLayout => ({ root: { props: {} }, content: [], zones: {} })

export function validateLayout(v: unknown): { ok: true; layout: PageLayout } | { ok: false; error: string } {
  if (!isObj(v) || !Array.isArray(v.content)) return { ok: false, error: 'The page layout is not valid' }
  if (JSON.stringify(v).length > MAX_BYTES) return { ok: false, error: 'The page is too large to save' }
  const zones = isObj(v.zones) ? v.zones : {}
  const lists: [string, unknown][] = [['content', v.content], ...Object.entries(zones)]
  const seen = new Set<string>()
  let count = 0
  const out: PageLayout = { root: { props: isObj(v.root) && isObj(v.root.props) ? v.root.props : {} }, content: [], zones: {} }
  for (const [where, list] of lists) {
    if (!Array.isArray(list)) return { ok: false, error: `The page layout is not valid (${where})` }
    const blocks: LayoutBlock[] = []
    for (const b of list) {
      if (!isObj(b) || typeof b.type !== 'string' || !isObj(b.props) || typeof b.props.id !== 'string' || !b.props.id) return { ok: false, error: 'A module is missing its id' }
      if (!(BLOCK_TYPES as readonly string[]).includes(b.type)) return { ok: false, error: `Unknown module “${b.type}”` }
      if (seen.has(b.props.id)) return { ok: false, error: `A module id is used twice (${b.props.id})` }
      seen.add(b.props.id)
      // Puck renders rich text through an unsanitized HTML fallback, and the sanitizer only cleans strings: anything else is refused.
      for (const f of RICH_FIELDS[b.type] ?? []) {
        if (f in b.props && typeof b.props[f] !== 'string') return { ok: false, error: `A ${b.type} module’s ${f} is not valid` }
      }
      if (++count > MAX_BLOCKS) return { ok: false, error: `A page can have at most ${MAX_BLOCKS} modules` }
      blocks.push(b as LayoutBlock)
    }
    if (where === 'content') out.content = blocks
    else out.zones![where] = blocks
  }
  return { ok: true, layout: out }
}

export function mapBlocks(l: PageLayout, fn: (b: LayoutBlock) => LayoutBlock): PageLayout {
  const zones = Object.fromEntries(Object.entries(l.zones ?? {}).map(([k, list]) => [k, list.map(fn)]))
  return { ...l, content: l.content.map(fn), zones }
}
