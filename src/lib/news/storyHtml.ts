import { convertLexicalToHTML, type HTMLConvertersFunction } from '@payloadcms/richtext-lexical/html'
import { HIGHLIGHT_NAMES } from '@/styles/richColors'
import { imageVersion, newsImagePath } from '@/lib/photos/version'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Story body → HTML: Story photo figures (made by /api/news-image) and brand highlight marks. */
export function storyHtml(body: unknown, ctx: { storyId: number; storyUpdatedAt: string }): string {
  if (!body || typeof body !== 'object' || !('root' in body)) return ''
  const converters: HTMLConvertersFunction = ({ defaultConverters }) => ({
    ...defaultConverters,
    text: (args) => {
      const html = typeof defaultConverters.text === 'function' ? (defaultConverters.text as (a: typeof args) => string)(args) : esc(String((args.node as { text?: string }).text ?? ''))
      const h = (args.node as { $?: { highlight?: string } }).$?.highlight
      return h && (HIGHLIGHT_NAMES as readonly string[]).includes(h) ? `<mark class="hl-${h}">${html}</mark>` : html
    },
    blocks: {
      storyPhoto: ({ node }: { node: unknown }) => {
        const f = (node as unknown as { fields: { id: string; photo?: { alt?: string; updatedAt?: string } | number; shape?: string; caption?: string; credit?: string } }).fields
        const photo = f.photo && typeof f.photo === 'object' ? f.photo : null
        const shape = f.shape === 'square' ? 'square' : 'wide'
        const src = newsImagePath(ctx.storyId, `inline-${f.id}`, imageVersion(ctx.storyUpdatedAt, photo?.updatedAt))
        const cap = f.caption?.trim() ? esc(f.caption.trim()) : '', credit = f.credit?.trim() ? esc(f.credit.trim()) : ''
        const [w, h] = shape === 'square' ? [1080, 1080] : [1600, 900]
        const img = `<img src="${src}" alt="${esc(photo?.alt ?? '')}" width="${w}" height="${h}" loading="lazy" decoding="async" />`
        // Credit on the photo (bottom left), caption under it.
        return `<figure class="story-photo story-photo--${shape}"><div class="story-photo__frame">${img}${credit ? `<span class="news-photo-credit news-photo-at--bottom-left">${credit}</span>` : ''}</div>${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`
      },
    },
  })
  return convertLexicalToHTML({ data: body as never, converters })
}
