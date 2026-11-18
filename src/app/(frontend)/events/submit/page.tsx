import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { EVENTS_TAG } from '@/lib/events/types'
import { chicagoToday } from '@/lib/schedule/chicago'
import { SubmitEventForm } from './SubmitEventForm'
import '../events.css'

export const metadata = { title: 'Submit an Event — Catholic Community Media' }

const getIntro = unstable_cache(async (): Promise<string> => {
  const payload = await getPayload({ config })
  const s = (await payload.findGlobal({ slug: 'eventSettings', depth: 0, overrideAccess: true })) as { intro?: string | null }
  return s.intro ?? ''
}, ['event-settings-intro-v1'], { tags: [EVENTS_TAG], revalidate: 3600 })

export default async function SubmitEventPage() {
  const intro = await getIntro()
  return (
    <main className="page evsubmit">
      <h1>Submit an Event</h1>
      {intro ? <p className="evsubmit__intro">{intro}</p> : null}
      <div className="blk-form"><SubmitEventForm today={chicagoToday()} /></div>
    </main>
  )
}
