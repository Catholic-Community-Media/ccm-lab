import { BLOCK_TYPES, COLUMN_BLOCKS, ENUM_PROPS, ITEM_PROPS, MAX_COLUMNS_MODULES, MAX_PER_COLUMN, MEDIA_PROPS, NUMBER_PROPS, PICK_PROPS, RICH_FIELDS, SLOT_FIELDS, STRING_PROPS, visibleSlots, WIDTHS } from './schema'

export type LayoutBlock = { type: string; props: { id: string } & Record<string, unknown> }
export type PageLayout = { root: { props?: Record<string, unknown> }; content: LayoutBlock[]; zones?: Record<string, LayoutBlock[]> }

const MAX_BLOCKS = 200
const MAX_BYTES = 500_000
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const absent = (v: unknown) => v === undefined || v === null
const isMedia = (v: unknown) => absent(v) || (isObj(v) && (absent(v.url) || typeof v.url === 'string') && ['alt', 'filename', 'mimeType'].every((k) => absent(v[k]) || typeof v[k] === 'string') && ['width', 'height'].every((k) => absent(v[k]) || typeof v[k] === 'number'))
const isPick = (v: unknown) => absent(v) || (isObj(v) && typeof v.id === 'number' && typeof v.title === 'string')
const isPrimitive = (v: unknown) => v === null || ['string', 'number', 'boolean'].includes(typeof v)

export const emptyLayout = (): PageLayout => ({ root: { props: {} }, content: [], zones: {} })

type Fail = { ok: false; error: string }
const fail = (error: string): Fail => ({ ok: false, error })

/**
 * Checks a layout from the client (or the database) before anything stores or renders it. Nested blocks (Columns slots)
 * are checked like top-level ones: known type, id unique across the whole tree, rich text a string, counted toward the limit.
 * A shown column holds at most MAX_PER_COLUMN modules; every column (hidden ones too) holds only COLUMN_BLOCKS types (so Columns
 * never nest); a layout has at most MAX_COLUMNS_MODULES Columns. Fixed-choice props (width, ENUM_PROPS) and plain-text props
 * (STRING_PROPS) are checked. The returned layout has every slot present (missing ones as []).
 */
export function validateLayout(v: unknown): { ok: true; layout: PageLayout } | Fail {
  if (!isObj(v) || !Array.isArray(v.content)) return fail('The page layout is not valid')
  if (JSON.stringify(v).length > MAX_BYTES) return fail('The page is too large to save')
  const zones = isObj(v.zones) ? v.zones : {}
  const lists: [string, unknown][] = [['content', v.content], ...Object.entries(zones)]
  const seen = new Set<string>()
  let count = 0
  let columns = 0

  // Checks one block (and, for Columns, its slots). `inColumn`: the block sits in a column.
  const check = (b: unknown, inColumn: boolean): Fail | null => {
    if (!isObj(b) || typeof b.type !== 'string' || !isObj(b.props) || typeof b.props.id !== 'string' || !b.props.id) return fail('A module is missing its id')
    if (!(BLOCK_TYPES as readonly string[]).includes(b.type)) return fail(`Unknown module “${b.type}”`)
    if (inColumn && !COLUMN_BLOCKS.includes(b.type)) return fail(b.type === 'Columns' ? 'Columns can’t go inside a column' : `A column can’t hold a “${b.type}” module`)
    if (seen.has(b.props.id)) return fail(`A module id is used twice (${b.props.id})`)
    seen.add(b.props.id)
    // Puck renders rich text through an unsanitized HTML fallback, and the sanitizer only cleans strings: anything else is refused.
    for (const f of RICH_FIELDS[b.type] ?? []) {
      if (f in b.props && typeof b.props[f] !== 'string') return fail(`A ${b.type} module’s ${f} is not valid`)
    }
    for (const f of STRING_PROPS[b.type] ?? []) {
      if (!absent(b.props[f]) && typeof b.props[f] !== 'string') return fail(`A ${b.type} module’s ${f} is not valid`)
    }
    const bad = (f: string) => fail(`A ${b.type} module’s ${f} is not valid`)
    for (const [f, [min, max]] of Object.entries(NUMBER_PROPS[b.type] ?? {})) {
      const n = (b.props as Record<string, unknown>)[f]
      if (!absent(n) && !(typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max)) return bad(f)
    }
    for (const f of MEDIA_PROPS[b.type] ?? []) {
      if (!isMedia(b.props[f])) return bad(f)
    }
    for (const f of PICK_PROPS[b.type] ?? []) {
      if (!isPick(b.props[f])) return bad(f)
    }
    for (const [f, spec] of Object.entries(ITEM_PROPS[b.type] ?? {})) {
      const list = b.props[f]
      if (absent(list)) continue
      if (!Array.isArray(list) || (spec.max !== undefined && list.length > spec.max)) return bad(f)
      for (const it of list) {
        if (!isObj(it)) return bad(f)
        if (spec.strings.some((k) => !absent(it[k]) && typeof it[k] !== 'string')) return bad(f)
        if (spec.media?.some((k) => !isMedia(it[k]))) return bad(f)
        if (Object.entries(spec.enums ?? {}).some(([k, allowed]) => !absent(it[k]) && !allowed.includes(it[k]))) return bad(f)
      }
    }
    // Fixed choices (they become class names): width on every module (a nested module's width is ignored when rendering), plus ENUM_PROPS.
    const enums: Record<string, readonly unknown[]> = { width: WIDTHS, ...ENUM_PROPS[b.type] }
    for (const [f, allowed] of Object.entries(enums)) {
      if (f in b.props && !allowed.includes(b.props[f])) return fail(`A ${b.type} module’s ${f} is not valid`)
    }
    if (++count > MAX_BLOCKS) return fail(`A page can have at most ${MAX_BLOCKS} modules`)
    const slots = SLOT_FIELDS[b.type]
    if (!slots) return null
    if (b.type === 'Columns' && ++columns > MAX_COLUMNS_MODULES) return fail(`A page can have at most ${MAX_COLUMNS_MODULES} Columns modules`)
    const shown = visibleSlots(b.type, b.props)
    for (const [k, val] of Object.entries(b.props)) {
      if (slots.includes(k)) {
        if (!Array.isArray(val)) return fail('A column is not valid')
        // A hidden column (col3 outside "Three equal") isn't capped, but its modules are still checked below.
        if (shown.includes(k) && val.length > MAX_PER_COLUMN) return fail(`A column can hold at most ${MAX_PER_COLUMN} modules`)
        for (const child of val) {
          const r = check(child, true)
          if (r) return r
        }
      } else if (!isPrimitive(val)) {
        // Puck treats an object prop of a slot-owning block as more fields of that block (so `{ col1: [...] }` would render
        // unchecked blocks): only plain values besides the slots.
        return fail(`A ${b.type} module’s ${k} is not valid`)
      }
    }
    return null
  }

  const out: PageLayout = { root: { props: isObj(v.root) && isObj(v.root.props) ? v.root.props : {} }, content: [], zones: {} }
  for (const [where, list] of lists) {
    if (!Array.isArray(list)) return fail(`The page layout is not valid (${where})`)
    for (const b of list) {
      const r = check(b, false)
      if (r) return r
    }
    if (where === 'content') out.content = list as LayoutBlock[]
    else out.zones![where] = list as LayoutBlock[]
  }
  // Missing slots become [] (what Puck's defaultSlots does on load), so a stored layout and the editor's copy match.
  // A null text prop is stored as absent (renderers only ever see a string or nothing).
  const clean = (b: LayoutBlock): LayoutBlock => {
    const nulls = (STRING_PROPS[b.type] ?? []).filter((k) => b.props[k] === null)
    if (!nulls.length) return b
    const props = { ...b.props }
    for (const k of nulls) delete props[k]
    return { ...b, props }
  }
  return { ok: true, layout: mapBlocks(out, (b0) => { const b = clean(b0); return SLOT_FIELDS[b.type] ? { ...b, props: { ...Object.fromEntries(SLOT_FIELDS[b.type].map((k) => [k, []])), ...b.props } } : b }) }
}

/**
 * THE tree walker: maps every block of a (validated) layout — content, zones and the blocks nested in slots (SLOT_FIELDS) —
 * through `fn`. A parent is mapped before its children, and the children walked are those of the block `fn` returned.
 * Sanitizing, hydrating, the Embed guard and the "which data does this page need" scans all go through here.
 */
export function mapBlocks(l: PageLayout, fn: (b: LayoutBlock) => LayoutBlock): PageLayout {
  const one = (b: LayoutBlock): LayoutBlock => {
    const m = fn(b)
    const slots = SLOT_FIELDS[m.type]
    if (!slots) return m
    const props = { ...m.props }
    for (const k of slots) if (Array.isArray(props[k])) props[k] = (props[k] as LayoutBlock[]).map(one)
    return { ...m, props }
  }
  const zones = Object.fromEntries(Object.entries(l.zones ?? {}).map(([k, list]) => [k, list.map(one)]))
  return { ...l, content: l.content.map(one), zones }
}

/** Every block of a layout, nested ones included (parents before their children). */
export function allBlocks(l: PageLayout): LayoutBlock[] {
  const out: LayoutBlock[] = []
  mapBlocks(l, (b) => (out.push(b), b))
  return out
}
