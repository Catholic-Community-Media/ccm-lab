import sanitizeHtml from 'sanitize-html'
import { mapBlocks, type PageLayout } from './layout'
import { RICH_FIELDS } from './schema'

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'hr', 'code', 'pre'],
  // Alignment only: p, h2–h4 and blockquote may keep `text-align: left|center|right`; every other style is dropped.
  allowedAttributes: { a: ['href', 'target', 'rel'], p: ['style'], h2: ['style'], h3: ['style'], h4: ['style'], blockquote: ['style'] },
  allowedStyles: { '*': { 'text-align': [/^(left|center|right)$/] } },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => (attribs.target === '_blank' ? { tagName, attribs: { ...attribs, rel: 'noopener noreferrer' } } : { tagName, attribs }),
  },
}

export const sanitizeRichHtml = (html: string): string => sanitizeHtml(html, OPTIONS)

export function sanitizeLayout(l: PageLayout): PageLayout {
  return mapBlocks(l, (b) => {
    const fields = RICH_FIELDS[b.type]
    if (!fields) return b
    const props = { ...b.props }
    for (const f of fields) if (typeof props[f] === 'string') props[f] = sanitizeRichHtml(props[f] as string)
    return { ...b, props }
  })
}
