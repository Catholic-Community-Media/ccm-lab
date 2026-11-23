import type { AdminViewServerProps } from 'payload'
import { redirect } from 'next/navigation'
import { canPledge, canRunDrive } from '@/access/roles'
import { loadPledge } from '@/lib/pledge/queries'
import { activeMatch, pledgeState } from '@/lib/pledge/state'
import { statusLine } from '@/lib/pledge/statusLine'
import { ScreenFrame } from '../screens/ScreenFrame'
import { PledgeDashboard } from './PledgeDashboard'
import './pledge.css'

/** Reads the clock outside render (react-hooks purity rule; as PrayerView). */
const clock = () => Date.now()
const one = (v: unknown) => (Array.isArray(v) ? v[0] : v) as string | undefined

/** /admin/pledge: go live / extend / end, the numbers, shout-out approvals, matches. Desktop layout. */
export async function PledgeView({ initPageResult, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  if (!req.user) redirect('/admin/login')
  if (!canPledge(req.user as never)) redirect('/admin')
  const now = clock()
  const pick = Number(one(searchParams?.drive)) || undefined
  const { drives, drive, matches, shoutouts, slots } = await loadPledge(req.payload, now, pick)
  const d = drive ?? drives[0] ?? null // no active drive: show the newest so staff can prepare it
  const full = d && d.id !== drive?.id ? await loadPledge(req.payload, now, d.id) : { matches, shoutouts }
  const st = d ? pledgeState(d, slots, now) : null
  const am = d ? activeMatch(full.matches, now) : null
  return (
    <ScreenFrame wide title="Pledge drive" hint={canRunDrive(req.user as never) ? 'Go live, extend or end; keep the thermometer current; approve shout-outs.' : 'Keep the thermometer current, approve shout-outs and run the matches.'}>
      <div className="pledge-admin">
        <PledgeDashboard
          canRun={canRunDrive(req.user as never)}
          drives={drives.map((x) => ({ id: x.id, name: x.name }))}
          drive={d}
          state={st?.state ?? 'off'}
          status={d && st ? statusLine(d, st, slots, now) : canRunDrive(req.user as never) ? 'No drive yet — create one with New drive.' : 'No drive yet.'}
          liveOverridden={!!d && d.liveOverride !== 'auto' && st?.source === 'manual'}
          driveOverridden={!!d && d.driveOverride !== 'auto'}
          matches={full.matches}
          activeMatchId={am?.match.id ?? null}
          shoutouts={full.shoutouts}
        />
      </div>
    </ScreenFrame>
  )
}
