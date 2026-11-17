import { convertLexicalToHTML, LinkHTMLConverter } from '@payloadcms/richtext-lexical/html'
import type { SerializedLinkNode } from '@payloadcms/richtext-lexical'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { PageLayout } from './layout'
import { sanitizeRichHtml } from './sanitize'

type DocToHref = (args: { linkNode: SerializedLinkNode }) => string

/** Nodes a Text module can't hold (images, tables, embedded blocks): a page using them is converted by hand. */
const UNSUPPORTED = new Set(['upload', 'table', 'relationship', 'block', 'inlineBlock'])

/** The unsupported node types in a page's old rich-text Content, in order of first appearance. */
export function unsupportedNodes(content: unknown): string[] {
  const found = new Set<string>()
  const walk = (nodes: unknown) => {
    if (!Array.isArray(nodes)) return
    for (const n of nodes as { type?: string; children?: unknown }[]) {
      if (n?.type && UNSUPPORTED.has(n.type)) found.add(n.type)
      walk(n?.children)
    }
  }
  walk((content as { root?: { children?: unknown } } | null)?.root?.children)
  return [...found]
}

/** Href for an internal link to a page (needs the link's doc populated, i.e. read with depth ≥ 1); '#' when unknown. */
export const pageLinkHref: DocToHref = ({ linkNode }) => {
  const doc = linkNode.fields?.doc as { relationTo?: string; value?: unknown } | null | undefined
  const v = doc?.value as { url?: string | null; kind?: string | null; route?: string | null } | null | undefined
  if (!v || typeof v !== 'object') return '#'
  if (doc?.relationTo === 'pages' && v.url) return v.kind === 'secure' ? `/secure/${v.url}` : `/${v.url}`
  if (doc?.relationTo === 'systemPages' && v.route) return v.route
  return '#'
}

/** A page's old rich-text Content as one Text module (null when there is no text). */
export function lexicalToLayout(content: unknown, opts: { internalDocToHref?: DocToHref } = {}): PageLayout | null {
  const root = (content as { root?: { children?: unknown[] } } | null)?.root
  if (!root?.children?.length) return null
  const html = sanitizeRichHtml(
    convertLexicalToHTML({
      data: content as SerializedEditorState,
      disableContainer: true,
      converters: ({ defaultConverters }) => ({ ...defaultConverters, ...LinkHTMLConverter({ internalDocToHref: opts.internalDocToHref ?? pageLinkHref }) }),
    }),
  )
  if (!html.replace(/<[^>]+>/g, '').trim()) return null
  return { root: { props: {} }, content: [{ type: 'Text', props: { id: 'text-legacy', text: html, width: 'normal' } }], zones: {} }
}
