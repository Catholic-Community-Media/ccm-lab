import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { Legend, WeekGrid } from '@/components/schedule/WeekGrid'
import { SPECIAL } from '@/lib/schedule/labels'
import { buildWeek } from '@/lib/schedule/week'
import { addDays, chicagoToday, chicagoWallToUtc } from '@/lib/schedule/chicago'
import { ScheduleEditor, type EditableRow } from '@/components/admin/schedule/ScheduleEditor'
import type { Airtime } from '@/lib/schedule/airtimes'
import { getScheduleInputs } from '@/lib/schedule/queries'
import { resolveSchedule, toJSON } from '@/lib/schedule/resolve'
import '@/components/admin/schedule/scheduleAdmin.css'

export async function ScheduleView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, 'admin', 'editor')) redirect('/admin')
  const market = searchParams?.market === 'nola' ? 'nola' : 'br'
  const today = chicagoToday()
  const offset = Math.min(3, Math.max(-1, Math.trunc(Number(searchParams?.week ?? 0)) || 0))
  const start = addDays(today, offset * 7)
  const inputs = await getScheduleInputs()
  const segs = resolveSchedule(inputs, market, chicagoWallToUtc(start, 0), chicagoWallToUtc(addDays(start, 7), 0)).map(toJSON)
  const [showRes, netRes] = await Promise.all([
    req.payload.find({ collection: 'shows', depth: 0, pagination: false, overrideAccess: true, select: { name: true, producedBy: true, updatedAt: true, airtimes: true } as never }),
    req.payload.find({ collection: 'networks', depth: 0, pagination: false, overrideAccess: true, select: { name: true } as never }),
  ])
  type ShowDoc = { id: number; name: string; producedBy: string; updatedAt: string; airtimes?: Airtime[] | null }
  const showDocs = showRes.docs as unknown as ShowDoc[]
  const rows: Record<string, EditableRow> = Object.fromEntries(showDocs.flatMap((s) => (s.airtimes ?? []).map((a) => [String(a.id), { showId: s.id, showName: s.name, producedBy: s.producedBy, base: s.updatedAt, airtime: a }])))
  const week = buildWeek(segs, start, today)
  const q = (p: Record<string, string | number>) => `/admin/schedule?${new URLSearchParams({ market, week: String(offset), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) })}`
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user} visibleEntities={visibleEntities}>
      <Gutter>
        <div className="sched-admin">
          <h1>Schedule</h1>
          <nav className="sched-admin__bar" aria-label="Schedule view">
            <div className="sched-admin__seg" aria-label="Market">
              <a href={q({ market: 'br' })} aria-current={market === 'br' ? 'page' : undefined}>Baton Rouge</a>
              <a href={q({ market: 'nola' })} aria-current={market === 'nola' ? 'page' : undefined}>New Orleans</a>
            </div>
            <div className="sched-admin__weeknav">
              {offset > -1 ? <a className="btn btn--style-secondary btn--size-medium" href={q({ week: offset - 1 })}>← Previous week</a> : null}
              {offset !== 0 ? <a className="btn btn--style-secondary btn--size-medium" href={q({ week: 0 })}>This week</a> : null}
              {offset < 3 ? <a className="btn btn--style-secondary btn--size-medium" href={q({ week: offset + 1 })}>Next week →</a> : null}
            </div>
          </nav>
          <p className="sched-admin__week">Week of {week[0]?.label} – {week[week.length - 1]?.label} · {market === 'br' ? 'Baton Rouge' : 'New Orleans'}</p>
          <p className="sched-admin__note">Past weeks show only the last 8 days of EWTN and special programming history. Click a Local show to edit its airtime.</p>
          <ScheduleEditor
            rows={rows}
            shows={showDocs.map((s) => ({ id: s.id, name: s.name })).sort((a, b) => a.name.localeCompare(b.name))}
            networks={(netRes.docs as unknown as { id: number; name: string }[]).map((n) => ({ id: n.id, name: n.name }))}
            actions={<Link className="btn btn--style-secondary btn--size-medium" href="/admin/collections/scheduleOverrides/create">{SPECIAL.add}</Link>}
          >
            <Legend />
            <WeekGrid days={week} editLinks market={market} editableIds={Object.keys(rows)} />
          </ScheduleEditor>
        </div>
      </Gutter>
    </DefaultTemplate>
  )
}
