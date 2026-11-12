import Script from 'next/script'
import type { HeadTag } from '@/lib/site/headCode'

/** Editor-supplied head tags. React 19 hoists meta/link/style into <head>. */
export function HeadTags({ tags }: { tags: HeadTag[] }) {
  return (
    <>
      {tags.map((t, i) => {
        if (t.tag === 'meta') return <meta key={i} {...t.attrs} />
        if (t.tag === 'link') return <link key={i} {...t.attrs} />
        if (t.tag === 'style') return <style key={i} dangerouslySetInnerHTML={{ __html: t.content ?? '' }} />
        const { src, ...rest } = t.attrs
        if (src) return <Script key={i} id={'page-head-' + i} src={src} strategy="afterInteractive" {...rest} />
        return (
          <Script key={i} id={'page-head-' + i} strategy="afterInteractive">
            {t.content ?? ''}
          </Script>
        )
      })}
    </>
  )
}
