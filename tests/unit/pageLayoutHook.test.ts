import { describe, expect, it } from 'vitest'
import { pageLayoutBeforeChange } from '@/lib/blocks/pageLayoutHook'

type Args = Parameters<typeof pageLayoutBeforeChange>[0]
const L = (...content: { type: string; props: Record<string, unknown> }[]) => ({ root: { props: {} }, content, zones: {} })
const text = (id: string, html = '<p>a</p>') => ({ type: 'Text', props: { id, text: html, width: 'normal' } })
const embed = (id: string) => ({ type: 'Embed', props: { id, html: '<b>x</b>' } })
const editor = { id: 2, role: 'editor' }
const admin = { id: 1, role: 'admin' }

/** Calls the hook the way Payload does, with only the arguments it reads. */
function run(o: { data: Record<string, unknown>; prev?: unknown; user?: object | null; context?: Record<string, unknown> }) {
  return pageLayoutBeforeChange({
    data: o.data,
    originalDoc: o.prev === undefined ? undefined : { layout: o.prev },
    req: { user: o.user ?? null, context: o.context ?? {} },
    operation: 'update',
  } as unknown as Args) as Record<string, unknown>
}
const editorSave = { pageLayoutWrite: true }
/** The field messages of the ValidationError a call throws ('' when it doesn't throw). */
function refusal(fn: () => unknown): string {
  try {
    fn()
    return ''
  } catch (e) {
    return ((e as { data?: { errors?: { message: string }[] } }).data?.errors ?? []).map((x) => x.message).join('; ') || String(e)
  }
}

describe('pageLayoutBeforeChange', () => {
  it('signed-in writes outside the page editor keep the stored layout', () => {
    const out = run({ data: { name: 'x', layout: L(text('old')) }, prev: L(text('new')), user: editor })
    expect(out.layout).toEqual(L(text('new')))
    expect(out.name).toBe('x')
    expect(run({ data: { layout: null }, prev: L(embed('e')), user: editor }).layout).toEqual(L(embed('e')))
    expect(run({ data: { layout: L(text('a')) }, prev: null, user: admin }).layout).toBeNull()
    // Creating a page (no stored doc): the layout is left out.
    expect('layout' in run({ data: { layout: L(embed('e')) }, user: admin })).toBe(false)
  })
  it('editor saves: Embed add, remove and null are refused for non-admins', () => {
    expect(refusal(() => run({ data: { layout: L(text('t'), embed('e')) }, prev: L(text('t')), user: editor, context: editorSave }))).toMatch(/Only admins/)
    expect(refusal(() => run({ data: { layout: L(text('t')) }, prev: L(text('t'), embed('e')), user: editor, context: editorSave }))).toMatch(/Only admins/)
    expect(refusal(() => run({ data: { layout: null }, prev: L(embed('e')), user: editor, context: editorSave }))).toMatch(/Only admins/)
    // Moving other modules around an untouched Embed is fine.
    expect(run({ data: { layout: L(embed('e'), text('t')) }, prev: L(text('t'), embed('e')), user: editor, context: editorSave }).layout).toBeTruthy()
    // Admins may change Embeds.
    expect(run({ data: { layout: L(embed('e')) }, prev: L(), user: admin, context: editorSave }).layout).toBeTruthy()
  })
  it('scripts without a user are trusted (but still validated and sanitized)', () => {
    const out = run({ data: { layout: L(embed('e'), text('t', '<p onclick="x()">hi</p><script>bad()</script>')) }, prev: L() })
    const layout = out.layout as ReturnType<typeof L>
    expect(layout.content.map((b) => b.type)).toEqual(['Embed', 'Text'])
    expect(layout.content[1].props.text).toBe('<p>hi</p>')
    expect(refusal(() => run({ data: { layout: L({ type: 'Nope', props: { id: 'n' } }) } }))).toMatch(/Nope/)
  })
  it('refuses rich text that is not a string', () => {
    const bad = { type: 'Text', props: { id: 'x', text: ['<img src=x onerror=alert(1)>'] } }
    expect(refusal(() => run({ data: { layout: L(bad) }, user: admin, context: editorSave }))).toMatch(/not valid/)
    expect(refusal(() => run({ data: { layout: L(bad) } }))).toMatch(/not valid/)
  })
  it('marks only editor autosaves', () => {
    expect(run({ data: { layout: L(text('t')) }, user: editor, context: { pageLayoutWrite: true, pageAutosave: true } }).editorAutosave).toBe(true)
    expect(run({ data: { layout: L(text('t')) }, user: editor, context: editorSave }).editorAutosave).toBe(false)
    expect(run({ data: { name: 'x' }, user: editor }).editorAutosave).toBe(false)
    expect(run({ data: { name: 'x', editorAutosave: true }, user: editor, context: { pageAutosave: true } }).editorAutosave).toBe(false)
  })
})
