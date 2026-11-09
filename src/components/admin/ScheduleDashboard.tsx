import type { ServerProps } from 'payload'
import { ImportEwtnButton } from './ImportEwtnButton'
import { hasRole } from '@/access/roles'
import { getScheduleInputs } from '@/lib/schedule/queries'
import { needsMatching } from '@/lib/schedule/needsMatching'
import type { EwtnEntry } from '@/lib/schedule/types'

const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('en-US', { timeZone: 'America/Chicago', dateStyle: 'medium', timeStyle: 'short' }) : 'never')

export async function ScheduleDashboard({ payload, user }: ServerProps) {
  if (!hasRole(user as never, 'admin', 'editor')) return null
  const [g, inputs] = await Promise.all([payload.findGlobal({ slug: 'ewtnSchedule' }), getScheduleInputs()])
  const failing = (g.consecutiveFailures ?? 0) >= 2
  const unmatched = needsMatching((g.entries ?? []) as EwtnEntry[], inputs.shows)
  return (
    <section style={{ marginTop: '2rem' }} aria-label="Schedule status">
      <h2>Schedule</h2>
      <p>
        EWTN import: last success <strong>{fmt(g.importedAt)}</strong> ({g.entryCount ?? 0} programs).{' '}
        <a href="/admin/schedule">Open the schedule calendar</a>
      </p>
      <ImportEwtnButton />
      {failing ? (
        <p role="alert" style={{ padding: '0.75rem', border: '2px solid #d13239', borderRadius: 6 }}>
          The EWTN import has failed {g.consecutiveFailures} times in a row ({g.lastError}). The schedule keeps the last good import and repeats last week where needed.
        </p>
      ) : null}
      <details>
        <summary>Needs matching: {unmatched.length} EWTN titles have no show page</summary>
        <p>Add a show (kind “national”) or add the title to an existing show’s Aliases to link it.</p>
        <ul>{unmatched.map((u) => <li key={u.title}>{u.title} <small>×{u.count}</small></li>)}</ul>
      </details>
    </section>
  )
}
