import type { Width } from '@/lib/blocks/schema'
import { Block } from './Block'
import type { MediaPick } from './fields'
import { Warning } from './Warning'
import { blockWarning } from '@/lib/blocks/warnings'

export function DocumentsBlock({ title, items = [], width, editing }: { title?: string; items?: { file?: MediaPick | null; label?: string }[]; width?: Width; editing?: boolean }) {
  const shown = items.filter((i) => i.file?.url)
  if (!shown.length) return editing ? <Block width={width}><Warning text={blockWarning('Documents', { items })!} /></Block> : null
  return (
    <Block width={width} className="blk-docs">
      {title ? <h2>{title}</h2> : null}
      <ul>
        {shown.map((i, n) => (
          <li key={n}><a href={i.file!.url} target="_blank" rel="noopener noreferrer">{i.label || i.file!.filename}<span className="visually-hidden"> (PDF, opens in a new tab)</span></a></li>
        ))}
      </ul>
    </Block>
  )
}
