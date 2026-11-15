import { describe, expect, it } from 'vitest'
import { ShowExtras } from '@/collections/ShowExtras'
import { buildBlocksConfig } from '@/blocks/config'

type Hook = (a: unknown) => Record<string, unknown>
const beforeChange = ShowExtras.hooks!.beforeChange![0] as unknown as Hook
const L = (...content: { type: string; props: Record<string, unknown> }[]) => ({ root: { props: {} }, content, zones: {} })
const embed = { type: 'Embed', props: { id: 'e', html: '<b>x</b>' } }
const text = { type: 'Text', props: { id: 't', text: '<p>a</p>', width: 'normal' } }
const run = (data: Record<string, unknown>, user: object | null, prev?: unknown) =>
  beforeChange({ data, originalDoc: prev === undefined ? undefined : { layout: prev }, req: { user, context: {} }, operation: 'update' })
const refusal = (fn: () => unknown) => {
  try { fn(); return '' } catch (e) { return ((e as { data?: { errors?: { message: string }[] } }).data?.errors ?? []).map((x) => x.message).join('; ') || String(e) }
}

describe('showExtras layout guard', () => {
  it('refuses a non-admin adding, removing or nulling an Embed, but lets an admin', () => {
    const editor = { id: 2, role: 'editor' }
    expect(refusal(() => run({ layout: L(text, embed) }, editor, L(text)))).toMatch(/Only admins/)
    expect(refusal(() => run({ layout: L(text) }, editor, L(text, embed)))).toMatch(/Only admins/)
    expect(refusal(() => run({ layout: null }, editor, L(embed)))).toMatch(/Only admins/)
    expect(run({ layout: L(embed) }, { id: 1, role: 'admin' }, L()).layout).toBeTruthy()
  })
  it('refuses non-string rich text and sanitizes the rest', () => {
    const bad = { type: 'Text', props: { id: 'x', text: ['<img src=x onerror=alert(1)>'] } }
    expect(refusal(() => run({ layout: L(bad) }, { id: 1, role: 'admin' }))).toMatch(/not valid/)
    const out = run({ layout: L({ type: 'Text', props: { id: 't', text: '<p onclick="x()">hi</p><script>bad()</script>' } }) }, null).layout as ReturnType<typeof L>
    expect(out.content[0].props.text).toBe('<p>hi</p>')
  })
  it('is public to read, staff to write, admins to delete', () => {
    const a = ShowExtras.access!
    const ctx = (role?: string) => ({ req: { user: role ? { role } : null } }) as never
    expect(a.read!(ctx('editor'))).toBe(true)
    expect(a.read!(ctx())).toEqual({ 'show.visible': { equals: true } })
    expect(a.create!(ctx('editor'))).toBe(true)
    expect(a.update!(ctx('volunteer'))).toBe(false)
    expect(a.delete!(ctx('editor'))).toBe(false)
    expect(a.delete!(ctx('admin'))).toBe(true)
  })
  it('the show zone drops People and Side menu, like the footer top', () => {
    const c = buildBlocksConfig({ role: 'editor', zone: 'show' })
    expect(Object.keys(c.components)).not.toContain('People')
    expect(Object.keys(c.components)).not.toContain('SideNav')
    expect(Object.keys(c.components)).toContain('Text')
    expect(c.categories?.core?.components).not.toContain('People')
  })
})
