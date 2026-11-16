import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ColumnsBlock } from '@/blocks/Columns'
import { buildBlocksConfig } from '@/blocks/config'
import { adminBlocksChanged } from '@/lib/blocks/adminGuard'
import { hydrateLayout, playlistIds } from '@/lib/blocks/hydrate'
import { allBlocks, mapBlocks, validateLayout, type LayoutBlock, type PageLayout } from '@/lib/blocks/layout'
import { pageLayoutBeforeChange } from '@/lib/blocks/pageLayoutHook'
import { sanitizeLayout } from '@/lib/blocks/sanitize'
import { COLUMN_BLOCKS, SLOT_FIELDS } from '@/lib/blocks/schema'

type B = { type: string; props: Record<string, unknown> & { id: string } }
const text = (id: string, html: unknown = '<p>Hi</p>'): B => ({ type: 'Text', props: { id, text: html, width: 'normal' } })
const embed = (id: string, html = '<b>x</b>'): B => ({ type: 'Embed', props: { id, html } })
const cols = (id: string, col1: unknown[] = [], col2: unknown[] = [], extra: Record<string, unknown> = {}): B => ({ type: 'Columns', props: { id, layout: 'equal', col1, col2, col3: [], width: 'wide', ...extra } })
const L = (...content: unknown[]) => ({ root: { props: {} }, content, zones: {} })
const asLayout = (...content: B[]) => L(...content) as PageLayout

describe('validateLayout with Columns', () => {
  it('accepts Columns holding allowed modules, nested blocks kept in place', () => {
    const l = L(cols('c', [text('a')], [text('b'), { type: 'TextImage', props: { id: 't', text: '<p>x</p>', image: null } }]))
    const r = validateLayout(l)
    expect(r).toMatchObject({ ok: true })
    expect(r.ok && (r.layout.content[0].props.col2 as B[])[1].props.id).toBe('t')
  })
  it('refuses a nested module whose rich text is not a string', () => {
    expect(validateLayout(L(cols('c', [text('a', ['<img src=x onerror=alert(1)>'])])))).toMatchObject({ ok: false, error: expect.stringMatching(/text/) })
    expect(validateLayout(L(cols('c', [], [{ type: 'TextImage', props: { id: 't', text: { html: '<script>' } } }])))).toMatchObject({ ok: false })
  })
  it('refuses unknown types, missing ids and ids used twice across the tree', () => {
    expect(validateLayout(L(cols('c', [{ type: 'Nope', props: { id: 'n' } }])))).toMatchObject({ ok: false, error: expect.stringMatching(/Nope/) })
    expect(validateLayout(L(cols('c', [{ type: 'Text', props: {} }])))).toMatchObject({ ok: false, error: expect.stringMatching(/id/) })
    expect(validateLayout(L(text('a'), cols('c', [text('a')])))).toMatchObject({ ok: false, error: expect.stringMatching(/twice/) })
    expect(validateLayout(L(cols('c', [text('a')], [text('a')])))).toMatchObject({ ok: false, error: expect.stringMatching(/twice/) })
    expect(validateLayout(L(cols('c', [text('c')])))).toMatchObject({ ok: false, error: expect.stringMatching(/twice/) })
  })
  it('refuses Columns inside Columns, and every type outside the column allowlist', () => {
    expect(validateLayout(L(cols('c', [cols('d')])))).toMatchObject({ ok: false, error: 'Columns can’t go inside a column' })
    for (const type of ['Embed', 'People', 'SideNav', 'LatestVideos', 'GoogleMap']) {
      expect(validateLayout(L(cols('c', [], [{ type, props: { id: 'x' } }]))), type).toMatchObject({ ok: false, error: `A column can’t hold a “${type}” module` })
    }
    for (const type of COLUMN_BLOCKS) expect(validateLayout(L(cols('c', [{ type, props: { id: 'x' } }]))), type).toMatchObject({ ok: true })
  })
  it('caps a column at 3 modules and a layout at 3 Columns modules', () => {
    expect(validateLayout(L(cols('c', [text('a'), text('b'), text('d')])))).toMatchObject({ ok: true })
    expect(validateLayout(L(cols('c', [text('a'), text('b'), text('d'), text('e')])))).toEqual({ ok: false, error: 'A column can hold at most 3 modules' })
    // Column 3 is capped only when it shows (Three equal); hidden, it isn't capped but its modules are still checked.
    const four = [text('a'), text('b'), text('d'), text('e')]
    expect(validateLayout(L(cols('c', [], [], { layout: 'three', col3: four })))).toEqual({ ok: false, error: 'A column can hold at most 3 modules' })
    expect(validateLayout(L(cols('c', [], [], { col3: four })))).toMatchObject({ ok: true })
    expect(validateLayout(L(cols('c', [], [], { col3: [embed('e')] })))).toMatchObject({ ok: false, error: expect.stringMatching(/Embed/) })
    expect(validateLayout(L(cols('c', [], [], { col3: [text('x', ['<b>'])] })))).toMatchObject({ ok: false })
    expect(validateLayout(L(cols('c1'), cols('c2'), cols('c3')))).toMatchObject({ ok: true })
    expect(validateLayout(L(cols('c1'), cols('c2'), cols('c3'), cols('c4')))).toEqual({ ok: false, error: 'A page can have at most 3 Columns modules' })
    // Zones count toward the same layout.
    expect(validateLayout({ ...L(cols('c1'), cols('c2'), cols('c3')), zones: { 'x:y': [cols('c4')] } })).toMatchObject({ ok: false })
  })
  it('counts nested modules toward the 200 limit', () => {
    const top = Array.from({ length: 194 }, (_, i) => text(`t${i}`))
    const three = (p: string) => [text(`${p}1`), text(`${p}2`), text(`${p}3`)]
    // 194 + 1 Columns + 3 + 2 nested = 200
    expect(validateLayout(L(...top, cols('c', three('a'), [text('b1'), text('b2')])))).toMatchObject({ ok: true })
    expect(validateLayout(L(...top, cols('c', three('a'), three('b'))))).toMatchObject({ ok: false, error: expect.stringMatching(/200/) })
  })
  it('refuses a slot that is not an array, and object props on Columns (Puck would treat them as more slots)', () => {
    expect(validateLayout(L(cols('c', 'nope' as never)))).toMatchObject({ ok: false })
    expect(validateLayout(L({ type: 'Columns', props: { id: 'c', col1: { 0: text('a') } } }))).toMatchObject({ ok: false })
    expect(validateLayout(L(cols('c', [], [], { layout: { col1: [embed('e')] } })))).toMatchObject({ ok: false, error: expect.stringMatching(/layout/) })
  })
})

describe('validateLayout: fixed choices, plain-text props and missing slots', () => {
  it('checks Columns layout, Text + image side and size, and width (top level and nested) against their choices', () => {
    expect(validateLayout(L(cols('c', [], [], { layout: 'four' })))).toMatchObject({ ok: false, error: expect.stringMatching(/layout/) })
    const ti = (props: Record<string, unknown>) => L({ type: 'TextImage', props: { id: 't', text: '<p>x</p>', ...props } })
    expect(validateLayout(ti({ side: 'top' }))).toMatchObject({ ok: false, error: expect.stringMatching(/side/) })
    expect(validateLayout(ti({ imageSize: 'huge' }))).toMatchObject({ ok: false, error: expect.stringMatching(/imageSize/) })
    expect(validateLayout(ti({ side: 'left', imageSize: 'medium', width: 'full' }))).toMatchObject({ ok: true })
    expect(validateLayout(L(text('a'), { type: 'Buttons', props: { id: 'b', width: 'x" onmouseover="' } }))).toMatchObject({ ok: false, error: expect.stringMatching(/width/) })
    expect(validateLayout(L(cols('c', [{ type: 'Text', props: { id: 'n', text: '<p>x</p>', width: 'giant' } }])))).toMatchObject({ ok: false, error: expect.stringMatching(/width/) })
    // Any of the three widths is fine nested (a module moved into a column keeps its width; the column ignores it).
    expect(validateLayout(L(cols('c', [{ type: 'Text', props: { id: 'n', text: '<p>x</p>', width: 'full' } }])))).toMatchObject({ ok: true })
  })
  it('refuses a caption that is not a string (it would crash the public page)', () => {
    expect(validateLayout(L({ type: 'Image', props: { id: 'i', caption: { a: 1 } } }))).toMatchObject({ ok: false, error: expect.stringMatching(/caption/) })
    expect(validateLayout(L(cols('c', [{ type: 'TextImage', props: { id: 't', caption: ['x'] } }])))).toMatchObject({ ok: false, error: expect.stringMatching(/caption/) })
    expect(validateLayout(L({ type: 'Image', props: { id: 'i', caption: 'ok' } }, { type: 'Image', props: { id: 'j' } }))).toMatchObject({ ok: true })
  })
  it('fills in missing slots as [] (as Puck does on load), leaving the input alone', () => {
    const input = L({ type: 'Columns', props: { id: 'c', layout: 'equal', col1: [text('a')] } })
    const r = validateLayout(input)
    expect(r.ok && r.layout.content[0].props).toEqual({ id: 'c', layout: 'equal', col1: [text('a')], col2: [], col3: [] })
    expect((input.content[0] as B).props.col2).toBeUndefined()
  })
})

describe('the tree walker reaches nested blocks', () => {
  const nested = asLayout(text('top'), cols('c', [text('a', '<p onclick="x()">a<script>alert(1)</script></p>')], [{ type: 'TextImage', props: { id: 'ti', text: '<p><img src=x onerror=alert(1)>b</p>' } }]))
  it('mapBlocks and allBlocks visit parents, then their children', () => {
    expect(allBlocks(nested).map((b) => b.props.id)).toEqual(['top', 'c', 'a', 'ti'])
    const out = mapBlocks(nested, (b) => ({ ...b, props: { ...b.props, seen: true } }))
    expect(((out.content[1].props.col1 as LayoutBlock[])[0].props.seen)).toBe(true)
  })
  it('sanitizeLayout cleans nested Text and Text + image', () => {
    const out = sanitizeLayout(nested)
    expect((out.content[1].props.col1 as LayoutBlock[])[0].props.text).toBe('<p>a</p>')
    expect((out.content[1].props.col2 as LayoutBlock[])[0].props.text).toBe('<p>b</p>')
  })
  it('hydrateLayout fills nested People / SideNav / LatestVideos, and playlistIds finds nested playlists', () => {
    // Not insertable in a column (validation refuses them), but the walker must not depend on that.
    const staff = [{ id: 1, name: 'S', people: [] }]
    const sideNav = { parent: null, items: [] }
    const url = 'https://www.youtube.com/playlist?list=PLabcdefghij'
    const l = asLayout(cols('c', [{ type: 'People', props: { id: 'p', section: null } }, { type: 'SideNav', props: { id: 's' } }], [{ type: 'LatestVideos', props: { id: 'v', url } }]))
    expect(playlistIds(l)).toEqual(['PLabcdefghij'])
    const out = hydrateLayout(l, { staff, sideNav, videos: { PLabcdefghij: [] } })
    const [p, s] = out.content[0].props.col1 as LayoutBlock[]
    expect(p.props.sections).toEqual(staff)
    expect(s.props.nav).toEqual(sideNav)
    expect((out.content[0].props.col2 as LayoutBlock[])[0].props.videos).toEqual([])
  })
  it('adminBlocksChanged sees an Embed nested in a column (added, edited or removed)', () => {
    const withEmbed = asLayout(cols('c', [embed('e')]))
    expect(adminBlocksChanged(withEmbed, asLayout(cols('c')))).toBe(true)
    expect(adminBlocksChanged(asLayout(cols('c')), withEmbed)).toBe(true)
    expect(adminBlocksChanged(asLayout(cols('c', [embed('e', '<i>changed</i>')])), withEmbed)).toBe(true)
    // Moving an untouched Embed is fine.
    expect(adminBlocksChanged(asLayout(embed('e'), cols('c')), withEmbed)).toBe(false)
  })
})

describe('saving Columns through the page hook', () => {
  const run = (layout: unknown, user: object) => {
    try {
      pageLayoutBeforeChange({ data: { layout }, originalDoc: { layout: L() }, req: { user, context: { pageLayoutWrite: true } }, operation: 'update' } as never)
      return ''
    } catch (e) {
      return ((e as { data?: { errors?: { message: string }[] } }).data?.errors ?? []).map((x) => x.message).join('; ') || String(e)
    }
  }
  it('refuses an Embed an editor puts in a column (and refuses it for admins too: not in the column allowlist)', () => {
    expect(run(L(cols('c', [embed('e')])), { id: 2, role: 'editor' })).toMatch(/column can’t hold/)
    expect(run(L(cols('c', [embed('e')])), { id: 1, role: 'admin' })).toMatch(/column can’t hold/)
    expect(run(L(cols('c', [text('a')])), { id: 2, role: 'editor' })).toBe('')
  })
})

describe('Columns in the editor config', () => {
  it('SLOT_FIELDS matches the slot fields of every config (all roles and zones), so no tree walk misses a slot', () => {
    for (const role of ['admin', 'editor', 'public'] as const) {
      for (const zone of ['page', 'footer-top', 'show'] as const) {
        const c = buildBlocksConfig({ role, zone })
        const found: Record<string, string[]> = {}
        for (const [name, comp] of Object.entries(c.components)) {
          const slots = Object.entries(comp.fields ?? {}).filter(([, f]) => (f as { type?: string }).type === 'slot').map(([k]) => k)
          if (slots.length) found[name] = slots
        }
        expect(found, `${role} ${zone}`).toEqual(SLOT_FIELDS)
      }
    }
  })
  it('sits in Sections after Headline, Cards and Text + image (all zones), with preset layouts and slots limited to the column allowlist', () => {
    for (const zone of ['page', 'footer-top', 'show'] as const) {
      const c = buildBlocksConfig({ role: 'editor', zone })
      expect(c.categories?.sections?.components).toEqual(['Headline', 'Cards', 'TextImage', 'Columns'])
      const f = c.components.Columns.fields!
      for (const k of ['col1', 'col2', 'col3']) {
        expect(f[k]).toMatchObject({ type: 'slot', allow: [...COLUMN_BLOCKS] })
        for (const name of (f[k] as { allow: string[] }).allow) expect(c.components[name], `${zone} ${name}`).toBeDefined()
      }
      expect(f.layout).toMatchObject({ type: 'radio', options: [{ label: 'Two equal', value: 'equal' }, { label: 'Wide + narrow', value: 'wide-left' }, { label: 'Narrow + wide', value: 'wide-right' }, { label: 'Three equal', value: 'three' }] })
      expect(c.components.Columns.defaultProps).toMatchObject({ layout: 'equal', width: 'wide' })
    }
  })
  it('modules inside a column have no Size option; at the top level they keep it', async () => {
    const c = buildBlocksConfig({ role: 'editor' })
    const text = c.components.Text
    const params = (parent: unknown) => ({ fields: text.fields, parent }) as never
    expect(Object.keys(await text.resolveFields!({ props: { id: 'a' } } as never, params({ type: 'Columns', props: { id: 'c' } })))).not.toContain('width')
    expect(Object.keys(await text.resolveFields!({ props: { id: 'a' } } as never, params(null)))).toContain('width')
    expect(Object.keys(await text.resolveFields!({ props: { id: 'a' } } as never, params({ type: 'root', props: {} })))).toContain('width')
  })
})

describe('ColumnsBlock', () => {
  const slot = (label: string) => {
    const Slot = (p?: { className?: string }) => createElement('div', { className: p?.className }, label)
    return Slot
  }
  it('renders two columns (the third ignored) unless the layout is three; unknown layouts fall back to two equal', () => {
    const two = renderToStaticMarkup(createElement(ColumnsBlock, { layout: 'wide-left', col1: slot('A'), col2: slot('B'), col3: slot('C') }))
    expect(two).toContain('blk-columns--wide-left')
    expect(two).toContain('A')
    expect(two).not.toContain('C')
    const three = renderToStaticMarkup(createElement(ColumnsBlock, { layout: 'three', col1: slot('A'), col2: slot('B'), col3: slot('C') }))
    expect(three.match(/blk-columns__col/g)).toHaveLength(3)
    expect(renderToStaticMarkup(createElement(ColumnsBlock, { layout: '"><script>' as never, col1: slot('A'), col2: slot('B') }))).toContain('blk-columns--equal')
  })
})

describe('layoutJson (editor dirty check)', () => {
  it('ignores key order, so Puck rebuilding a Columns block (slots first) is not an edit', async () => {
    const { layoutJson } = await import('@/lib/blocks/autosave')
    const a = L(cols('c', [text('a')]))
    const b = { zones: {}, content: [{ props: { col3: [], col2: [], col1: [{ props: { width: 'normal', text: '<p>Hi</p>', id: 'a' }, type: 'Text' }], width: 'wide', layout: 'equal', id: 'c' }, type: 'Columns' }], root: { props: {} } }
    expect(layoutJson(a)).toBe(layoutJson(b))
    expect(layoutJson(a)).not.toBe(layoutJson(L(cols('c', [text('a', '<p>Changed</p>')]))))
    // Array order still matters (moving modules is an edit).
    expect(layoutJson(L(text('a'), text('b')))).not.toBe(layoutJson(L(text('b'), text('a'))))
  })
})

describe('Columns editor notes', () => {
  it('warns about a full shown column, too many Columns on the page, and modules kept in a hidden column 3', async () => {
    const { blockWarning, columnsNotes, COLUMN_FULL, COLUMN3_HIDDEN, TOO_MANY_COLUMNS } = await import('@/lib/blocks/warnings')
    const four = [text('a'), text('b'), text('d'), text('e')]
    expect(COLUMN_FULL).toBe('A column can hold at most 3 modules — remove one to save.')
    expect(COLUMN3_HIDDEN).toBe('Column 3 is hidden in this layout. Its modules are kept, but they won’t show.')
    expect(blockWarning('Columns', cols('c', four).props)).toBe(COLUMN_FULL)
    expect(blockWarning('Columns', cols('c', [], [], { col3: four }).props)).toBeNull()
    expect(columnsNotes(cols('c').props, 1)).toEqual([])
    expect(columnsNotes(cols('c', four).props, 4)).toEqual([COLUMN_FULL, TOO_MANY_COLUMNS])
    expect(columnsNotes(cols('c', [], [], { col3: [text('x')] }).props, 1)).toEqual([COLUMN3_HIDDEN])
    expect(columnsNotes(cols('c', [], [], { layout: 'three', col3: [text('x')] }).props, 1)).toEqual([])
  })
  it('ColumnsBlock puts the notes above the columns', () => {
    const out = renderToStaticMarkup(createElement(ColumnsBlock, { notes: createElement('p', { className: 'blk-warning' }, 'N') }))
    expect(out).toMatch(/^<section[^>]*><p class="blk-warning">N<\/p><div class="blk-columns__col">/)
  })
})
