import { EmbedFacade } from '@/components/EmbedFacade'
import type { ShowHeaderPreview } from '@/lib/shows/headerPreview'

/**
 * Inside the page editor's preview, above a show page's modules: the header as the show's settings make it (not editable
 * here) and a way to the show form. A plain <img> and its own small stylesheet, since the preview has no next/image or shows.css.
 */
export function ShowHeaderBand({ h }: { h: ShowHeaderPreview }) {
  return (
    <section className={`pe-showhead pe-showhead--${h.style}`} aria-label="Show header">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {h.banner ? <img className="pe-showhead__bg" src={h.banner} alt="" /> : null}
      <div className="pe-showhead__inner">
        <div className="pe-showhead__text">
          <p className="pe-showhead__kicker">{h.kicker}</p>
          <p className="pe-showhead__title">{h.title}</p>
          {h.hosts ? <p className="pe-showhead__hosts">{h.hosts}</p> : null}
          {h.description ? <p className="pe-showhead__desc">{h.description}</p> : null}
        </div>
        {h.player ? <div className="pe-showhead__player"><EmbedFacade src={h.player.src} title={h.player.title} label={h.player.label} poster={h.player.poster} /></div> : null}
      </div>
      <div className="pe-showhead__bar">
        <span>{h.warning ?? 'This header comes from the show’s settings, not from modules.'}</span>
        {/* _top: leave the editor (and its preview frame) for the Shows form. */}
        <a className="pe-showhead__edit" href={h.editHref} target="_top">Edit header &amp; show details</a>
      </div>
    </section>
  )
}
