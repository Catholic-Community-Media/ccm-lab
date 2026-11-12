import Script from 'next/script'
import type { HeadTag } from '@/lib/site/headCode'

const PROP: Record<string, string> = {
  charset: 'charSet',
  'http-equiv': 'httpEquiv',
  crossorigin: 'crossOrigin',
  referrerpolicy: 'referrerPolicy',
  class: 'className',
  nomodule: 'noModule',
  fetchpriority: 'fetchPriority',
  hreflang: 'hrefLang',
  imagesrcset: 'imageSrcSet',
  imagesizes: 'imageSizes',
}
export function toProps(attrs: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(attrs)) out[PROP[k] ?? k] = v
  return out
}

/** Editor-supplied head tags. React 19 hoists meta/link/style into <head>. */
export function HeadTags({ tags, pageId }: { tags: HeadTag[]; pageId: number | string }) {
  return (
    <>
      {tags.map((t, i) => {
        const props = toProps(t.attrs)
        if (t.tag === 'meta') return <meta key={i} {...props} />
        if (t.tag === 'link') return <link key={i} {...props} />
        if (t.tag === 'style') return <style key={i} dangerouslySetInnerHTML={{ __html: t.content ?? '' }} />
        const { src, ...rest } = props
        const id = `page-head-${pageId}-${i}`
        if (src) return <Script key={id} id={id} src={src} strategy="afterInteractive" {...rest} />
        return (
          <Script key={id} id={id} strategy="afterInteractive">
            {t.content ?? ''}
          </Script>
        )
      })}
    </>
  )
}
