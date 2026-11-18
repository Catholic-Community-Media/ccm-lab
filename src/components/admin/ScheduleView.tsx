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
import { getScheduleInputs } from '@/lib/schedule/queries'
import { resolveSchedule, toJSON } from '@/lib/schedule/resolve'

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
  const q = (p: Record<string, string | number>) => `/admin/schedule?${new URLSearchParams({ market, week: String(offset), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) })}`
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user} visibleEntities={visibleEntities}>
      <Gutter>
        <h1>Schedule</h1>
        <p>
          <a href={q({ market: 'br' })} aria-current={market === 'br' ? 'page' : undefined}>Baton Rouge</a> ·{' '}
          <a href={q({ market: 'nola' })} aria-current={market === 'nola' ? 'page' : undefined}>New Orleans</a> ·{' '}
          {offset > -1 ? <a href={q({ week: offset - 1 })}>← Previous week</a> : null}{offset > -1 && offset < 3 ? ' · ' : null}{offset < 3 ? <a href={q({ week: offset + 1 })}>Next week →</a> : null}
        </p>
        <p><small>Past weeks show only the last 8 days of EWTN and special programming history.</small></p>
        <p>
          <Link className="btn btn--style-primary" href="/admin/collections/scheduleSlots/create">Add weekly program</Link>{' '}
          <Link className="btn btn--style-secondary" href="/admin/collections/scheduleOverrides/create">{SPECIAL.add}</Link>
        </p>
        <Legend />
        <WeekGrid days={buildWeek(segs, start, today)} editLinks market={market} />
      </Gutter>
    </DefaultTemplate>
  )
}
