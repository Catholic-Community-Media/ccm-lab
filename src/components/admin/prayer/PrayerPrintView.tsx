import type { AdminViewServerProps } from 'payload'
import { redirect } from 'next/navigation'
import { hasRole } from '@/access/roles'
import { displayName } from '@/lib/prayer/displayName'
import { digestTitle } from '@/lib/prayer/email'
import { listIntentions } from '@/lib/prayer/queries'
import { resolveRange } from '@/lib/prayer/range'
import type { PrayerSettings } from '@/lib/prayer/types'
import { fontVariables } from '@/styles/fonts'
import { PrintNow } from './PrintNow'
import './prayer.css'

const one = (v: unknown) => (Array.isArray(v) ? v[0] : v) as string | undefined
const clock = () => Date.now()

/** /admin/prayer/print: a plain page for paper. No Payload screen frame; it opens the print dialog itself. */
export async function PrayerPrintView({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!hasRole(req.user as never, 'admin', 'editor')) redirect('/admin')
  const s = (await req.payload.findGlobal({ slug: 'prayerSettings', depth: 0, overrideAccess: true })) as unknown as PrayerSettings
  const r = resolveRange({ range: one(searchParams?.range), from: one(searchParams?.from), to: one(searchParams?.to) }, s, clock())
  const rows = await listIntentions(req.payload, r)
  const list = [...rows].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const title = r.range === 'since' ? digestTitle(r.to) : r.label
  return (
    <div className={`prayer-print ${fontVariables}`}>
      <header className="prayer-print__head">
        <h1>Prayer intentions · {title}</h1>
        <p>{list.length} intention{list.length === 1 ? '' : 's'}</p>
        <PrintNow />
      </header>
      <ol className="prayer-print__list">
        {list.map((i) => (
          <li key={i.id}>
            <h2>{displayName(i)} <small>({[i.firstName, i.lastName].filter(Boolean).join(' ') || 'no name given'})</small></h2>
            <p>{i.intention}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
