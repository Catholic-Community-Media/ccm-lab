import type { AdminViewServerProps } from 'payload'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { getShowPages } from '@/lib/staff/showPagesData'
import { ScreenFrame } from '../screens/ScreenFrame'

/** /admin/show-pages: every visible show and its page extras, each with Edit page. Full screen, server-rendered. */
export async function ShowPagesView({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, 'admin', 'editor')) redirect('/admin')
  const rows = await getShowPages(req.payload, req.user.id)
  return (
    <ScreenFrame title="Show pages" hint="Edit page adds photos, videos or buttons below a show’s header. Header changes the banner, player, artwork and hosts (the show’s settings).">
      <ul className="cs__list" aria-label="Shows">
        {rows.map((r) => (
          <li key={r.id} className="cs__row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {r.artwork ? <img className="cs__thumb" src={r.artwork} alt="" width={48} height={48} /> : <span className="cs__thumb" aria-hidden="true" />}
            <span className="cs__rowtext">
              <span className="cs__rowtitle">{r.name}</span>
              <span className="cs__sub">/shows/{r.slug}{r.edited ? ` · ${r.edited}` : ''}</span>
            </span>
            <span className={`cs__chip cs__chip--${r.status === 'Has extras' ? 'live' : 'off'}`}>{r.status}</span>
            <a className="cs__btn cs__btn--ghost" href={`/admin/collections/shows/${r.id}`} aria-label={`Header and show details: ${r.name}`}>Header</a>
            <a className="cs__btn" href={r.href} aria-label={`Edit page: ${r.name}`}>Edit page</a>
          </li>
        ))}
      </ul>
    </ScreenFrame>
  )
}
