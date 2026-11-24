import { convertLexicalToHTML, LinkHTMLConverter } from '@payloadcms/richtext-lexical/html'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { pageLinkHref } from '@/lib/blocks/fromLexical'
import { sanitizeRichHtml } from '@/lib/blocks/sanitize'

const isLexical = (v: unknown): v is { root: { children?: unknown[] } } => !!v && typeof v === 'object' && 'root' in v
/** Short site rich text → safe HTML ('' when empty). Internal links need the doc read at depth ≥ 1 (findGlobal's default is 2). */
export function richHtml(v: unknown): string {
  if (!isLexical(v) || !v.root.children?.length) return ''
  const html = sanitizeRichHtml(convertLexicalToHTML({ data: v as unknown as SerializedEditorState, disableContainer: true,
    converters: ({ defaultConverters }) => ({ ...defaultConverters, ...LinkHTMLConverter({ internalDocToHref: pageLinkHref }) }) }))
  return html.replace(/<[^>]+>/g, '').trim() ? html : ''
}
