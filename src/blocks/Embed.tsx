import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'

export function EmbedBlock({ html, url, title, height = 400, width }: { html?: string; url?: string; title?: string; height?: number; width?: Width }) {
  const src = url && /^https:\/\//.test(url) ? url : undefined
  if (!src && !html) return null
  return (
    <Block width={width} className="blk-embed">
      <iframe
        title={title || 'Embedded content'}
        height={height}
        loading="lazy"
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"
        {...(src ? { src } : { srcDoc: html })}
      />
    </Block>
  )
}
