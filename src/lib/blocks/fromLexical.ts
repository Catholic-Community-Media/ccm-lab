import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { PageLayout } from './layout'
import { sanitizeRichHtml } from './sanitize'

/** A page's old rich-text Content as one Text module (null when there is no text). */
export function lexicalToLayout(content: unknown): PageLayout | null {
  const root = (content as { root?: { children?: unknown[] } } | null)?.root
  if (!root?.children?.length) return null
  const html = sanitizeRichHtml(convertLexicalToHTML({ data: content as SerializedEditorState, disableContainer: true }))
  if (!html.replace(/<[^>]+>/g, '').trim()) return null
  return { root: { props: {} }, content: [{ type: 'Text', props: { id: 'text-legacy', text: html, width: 'normal' } }], zones: {} }
}
