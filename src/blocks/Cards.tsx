import { safeHref } from '@/lib/blocks/links'
import { blockWarning } from '@/lib/blocks/warnings'
import { Block } from './Block'
import type { MediaPick } from './fields'
import { Warning } from './Warning'

export type CardItem = { image?: MediaPick | null; title?: string; text?: string; href?: string; linkLabel?: string }
export type CardsStyle = 'images' | 'text'

/**
 * Two to four equal cards in a row (two per row on tablets, stacked on phones). A card with a usable link is one link as a whole
 * (a single <a>, so the touch target is the whole card); without one it is plain text. Titles are h3s under the page's h2s.
 */
export function CardsBlock({ items = [], style, editing }: { items?: CardItem[]; style?: CardsStyle; editing?: boolean }) {
  const shown = items.filter((i) => i && (i.title || i.text || i.image?.url))
  const warning = editing ? blockWarning('Cards', { items: shown }) : null
  if (!shown.length) return warning ? <Block width="wide"><Warning text={warning} /></Block> : null
  const withImages = style !== 'text'
  return (
    <Block width="wide" className={`blk-cards blk-cards--${Math.min(Math.max(shown.length, 1), 4)} blk-cards--${withImages ? 'images' : 'text'}`}>
      {warning ? <Warning text={warning} /> : null}
      <ul className="blk-cards__list">
        {shown.map((i, n) => {
          const href = safeHref(i.href?.trim())
          const inner = (
            <>
              {withImages && i.image?.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="blk-card__img" src={i.image.url} alt={i.image.alt} width={i.image.width} height={i.image.height} loading="lazy" />
              ) : null}
              <div className="blk-card__body">
                {i.title ? <h3 className="blk-card__title">{i.title}</h3> : null}
                {i.text ? <p className="blk-card__text">{i.text}</p> : null}
                {href && i.linkLabel ? <p className="blk-card__more">{i.linkLabel}</p> : null}
              </div>
            </>
          )
          return <li key={n}>{href ? <a className="blk-card blk-card--link" href={href}>{inner}</a> : <div className="blk-card">{inner}</div>}</li>
        })}
      </ul>
    </Block>
  )
}
