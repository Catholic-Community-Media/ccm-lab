import type { AdminViewServerProps } from 'payload'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { listIntentions } from '@/lib/prayer/queries'
import { resolveRange } from '@/lib/prayer/range'
import type { PrayerSettings } from '@/lib/prayer/types'
import { ScreenFrame } from '../screens/ScreenFrame'
import { PrayerTable } from './PrayerTable'
import './prayer.css'

const one = (v: unknown) => (Array.isArray(v) ? v[0] : v) as string | undefined
const clock = () => Date.now()

/** /admin/prayer: the morning list. Approve names for the website, print, download or email it. */
export async function PrayerView({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, 'admin', 'editor')) redirect('/admin')
  const s = (await req.payload.findGlobal({ slug: 'prayerSettings', depth: 0, overrideAccess: true })) as unknown as PrayerSettings
  const focus = Number(one(searchParams?.id))
  const from = one(searchParams?.from)
  const to = one(searchParams?.to)
  const r = resolveRange({ range: one(searchParams?.range) ?? (Number.isInteger(focus) ? '30d' : null), from, to }, s, clock())
  const rows = await listIntentions(req.payload, r)
  return (
    <ScreenFrame wide title="Prayer intentions" hint="Approve names for the website’s list, then print, download or email the intentions for prayer.">
      <div className="prayer-admin">
        {s.pauseAll ? (
          <p className="prayer-admin__warn">
            Prayer emails are paused. Turn them back on in{' '}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/admin/globals/prayerSettings">Prayer settings</a>.
          </p>
        ) : null}
        <PrayerTable rows={rows} range={{ range: r.range, from: r.range === 'custom' ? from ?? '' : '', to: r.range === 'custom' ? to ?? '' : '' }} focusId={Number.isInteger(focus) ? focus : null} />
      </div>
    </ScreenFrame>
  )
}
