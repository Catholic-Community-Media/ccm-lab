import type { Width } from '@/lib/blocks/schema'
import { zeffyFormPath } from '@/lib/blocks/embeds'
import { ZeffyEmbed } from '@/components/ZeffyEmbed'
import { Block } from './Block'

export function EmbedBlock({ html, url, title, height = 400, width }: { html?: string; url?: string; title?: string; height?: number; width?: Width }) {
  const src = url && /^https:\/\//.test(url) ? url : undefined
  if (!src && !html) return null
  // Zeffy's pasted embed code only works on the page itself (in the sandbox it shows "Open the form"); only its form path is used.
  const zeffy = zeffyFormPath(src ?? html ?? '')
  if (zeffy) return <Block width={width} className="blk-embed blk-zeffy"><ZeffyEmbed path={zeffy} title={title || 'Donation form'} /></Block>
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
