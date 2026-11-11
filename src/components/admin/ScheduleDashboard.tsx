import Link from 'next/link'
import type { ServerProps } from 'payload'
import { ImportEwtnButton } from './ImportEwtnButton'
import { hasRole } from '@/access/roles'
import { getScheduleInputs } from '@/lib/schedule/queries'
import { needsMatching } from '@/lib/schedule/needsMatching'
import type { EwtnEntry } from '@/lib/schedule/types'

const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('en-US', { timeZone: 'America/Chicago', dateStyle: 'medium', timeStyle: 'short' }) : 'never')

export async function ScheduleDashboard({ payload, user }: ServerProps) {
  if (!hasRole(user as never, 'admin', 'editor')) return null
  const [g, inputs, hidden] = await Promise.all([
    payload.findGlobal({ slug: 'ewtnSchedule' }),
    getScheduleInputs(),
    payload.find({ collection: 'shows', where: { and: [{ visible: { equals: false } }, { kind: { equals: 'national' } }] }, sort: 'name', limit: 200, depth: 0, pagination: false }),
  ])
  const waiting = hidden.docs
  const failing = (g.consecutiveFailures ?? 0) >= 2
  const unmatched = needsMatching((g.entries ?? []) as EwtnEntry[], inputs.shows)
  return (
    <section style={{ marginTop: '2rem' }} aria-label="Schedule status">
      <h2>Schedule</h2>
      <p>
        EWTN import: last success <strong>{fmt(g.importedAt)}</strong> ({g.entryCount ?? 0} programs).{' '}
        <Link href="/admin/schedule">Open the schedule calendar</Link>
      </p>
      <ImportEwtnButton />
      {failing ? (
        <p role="alert" style={{ padding: '0.75rem', border: '2px solid #d13239', borderRadius: 6 }}>
          The EWTN import has failed {g.consecutiveFailures} times in a row ({g.lastError}). The schedule keeps the last good import and repeats last week where needed.
        </p>
      ) : null}
      <details>
        <summary>Show pages waiting for details: {waiting.length}</summary>
        <p>Open each one, press “Fill from EWTN” (or write the blurb), check it, then tick Visible. To merge a duplicate title, add it to the other show’s Aliases and delete this one.</p>
        <ul>{waiting.map((s) => <li key={s.id}><a href={`/admin/collections/shows/${s.id}`}>{s.name}</a></li>)}</ul>
      </details>
      <p>{unmatched.length} schedule titles have no show yet; the next import creates them.</p>
    </section>
  )
}
