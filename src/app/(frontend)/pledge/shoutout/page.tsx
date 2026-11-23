import { cookies } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import { Container, PageHero } from '@/components/ui'
import { toDrive } from '@/lib/pledge/normalize'
import { volunteerDrive } from '@/lib/pledge/state'
import { NO_DRIVE } from '@/lib/pledge/types'
import { readVolunteerCookie, VOLUNTEER_COOKIE } from '@/lib/pledge/volunteer'
import { VolunteerForm } from './VolunteerForm'
import '@/components/pledge/volunteer.css'

/** Reads the clock outside render (react-hooks purity rule). */
const clock = () => Date.now()

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Pledge shout-outs', robots: { index: false, follow: false } }

/** Phone-bank volunteers: passcode, then a quick shout-out form. Staff approve before anything is public. */
export default async function VolunteerPage() {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'pledgeDrives', depth: 0, limit: 200, pagination: false, overrideAccess: true, showHiddenFields: true })
  const d = volunteerDrive(docs.map((x) => toDrive(x as never)), clock())
  const hash = d ? ((docs.find((x) => Number(x.id) === d.id) as { passcodeHash?: string } | undefined)?.passcodeHash ?? '') : ''
  const unlocked = !!d && readVolunteerCookie((await cookies()).get(VOLUNTEER_COOKIE)?.value, d.id, hash, process.env.PAYLOAD_SECRET ?? '')
  return (
    <main className="vol-page">
      <PageHero kicker={d?.name} title="Pledge shout-outs" />
      <Container width="reading" className="vol">
        {!d || !hash ? <p className="vol__empty">{NO_DRIVE}</p> : <VolunteerForm unlocked={unlocked} clubs={d.clubs.map((c) => c.name)} />}
      </Container>
    </main>
  )
}
