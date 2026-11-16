import sanitizeHtml from 'sanitize-html'
import { mapBlocks, type PageLayout } from './layout'
import { RICH_FIELDS } from './schema'
import { HIGHLIGHT_CLASSES, TEXT_COLOR_CLASSES } from '@/styles/richColors'

const BRAND_CLASSES: Record<string, readonly string[]> = { span: TEXT_COLOR_CLASSES, mark: HIGHLIGHT_CLASSES }
const hasBrandClass = (tag: string, cls: string | undefined) => (cls ?? '').split(/\s+/).some((c) => BRAND_CLASSES[tag]?.includes(c))

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'hr', 'code', 'pre', 'span', 'mark'],
  // Alignment only: p, h2–h4 and blockquote may keep `text-align: left|center|right`; every other style is dropped.
  // span/mark keep a class only when it is a brand colour (tc-*) / highlight (hl-*).
  allowedAttributes: { a: ['href', 'target', 'rel'], p: ['style'], h2: ['style'], h3: ['style'], h4: ['style'], blockquote: ['style'], span: ['class'], mark: ['class'] },
  allowedClasses: { span: [...TEXT_COLOR_CLASSES], mark: [...HIGHLIGHT_CLASSES] },
  allowedStyles: { '*': { 'text-align': [/^(left|center|right)$/] } },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => (attribs.target === '_blank' ? { tagName, attribs: { ...attribs, rel: 'noopener noreferrer' } } : { tagName, attribs }),
  },
  // A span/mark without a brand class is unwrapped (its text stays). Not transformTags: renaming a tag to drop it
  // leaks into the next sibling's closing tag in sanitize-html 2.18 (</unwrap>).
  exclusiveFilter: (frame) => ((frame.tag === 'span' || frame.tag === 'mark') && !hasBrandClass(frame.tag, frame.attribs.class) ? 'excludeTag' : false),
}

export const sanitizeRichHtml = (html: string): string => sanitizeHtml(html, OPTIONS)

/** True for rich text with nothing to show (e.g. the editor's empty `<p></p>`): no text and no rule. */
export const richTextIsEmpty = (html: string): boolean => !/<hr\b/i.test(html) && html.replace(/<[^>]*>/g, '').replace(/&nbsp;|\s/g, '') === ''

/** Sanitizes the rich fields of every block, nested ones included; empty rich text is stored as '' (so modules can tell it's empty). */
export function sanitizeLayout(l: PageLayout): PageLayout {
  return mapBlocks(l, (b) => {
    const fields = RICH_FIELDS[b.type]
    if (!fields) return b
    const props = { ...b.props }
    for (const f of fields) {
      if (typeof props[f] !== 'string') continue
      const clean = sanitizeRichHtml(props[f] as string)
      props[f] = richTextIsEmpty(clean) ? '' : clean
    }
    return { ...b, props }
  })
}
