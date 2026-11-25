import { getPayload } from 'payload'
import config from '@payload-config'
import { textToLexical } from '@/lib/richText/textToLexical'

// Plan 18 lab states for e2e and the walkthrough: info | urgent | gold | violet | liturgical | long | past | off.
const S = process.env.ANNOUNCE_STATE ?? 'off'
const LONG = 'The office is closed Friday for Thanksgiving. Wake Up! airs a Best of show, and the Rosary and Mass follow the usual EWTN schedule. Call (225) 448-3754 Monday for anything urgent.'
const data: Record<string, unknown> = {
  info: { enabled: true, text: textToLexical('Christmas Mass schedule is posted.'), icon: 'calendar', tone: 'info', startsAt: null, endsAt: null, hideDuringPledge: false },
  urgent: { enabled: true, text: textToLexical('Severe weather: the office is closed today.'), icon: 'weather', tone: 'urgent', startsAt: null, endsAt: null, hideDuringPledge: false },
  gold: { enabled: true, text: textToLexical('Thank you! The fall drive reached its goal.'), icon: 'celebrate', tone: 'gold', startsAt: null, endsAt: null, hideDuringPledge: false },
  violet: { enabled: true, text: textToLexical('Advent Lessons and Carols, Sunday at 4 PM.'), icon: 'church', tone: 'violet', startsAt: null, endsAt: null, hideDuringPledge: false },
  liturgical: { enabled: true, text: textToLexical('Pray with us: the Rosary at 7 PM every night this season.'), icon: 'heart', tone: 'liturgical', startsAt: null, endsAt: null, hideDuringPledge: false },
  long: { enabled: true, text: textToLexical(LONG), icon: 'bell', tone: 'info', startsAt: null, endsAt: null, hideDuringPledge: false },
  past: { enabled: true, text: textToLexical('This ended yesterday.'), icon: 'clock', tone: 'info', startsAt: null, endsAt: new Date(Date.now() - 86_400_000).toISOString(), hideDuringPledge: false },
  off: { enabled: false },
}
if (!(S in data)) throw new Error(`ANNOUNCE_STATE must be one of ${Object.keys(data).join(', ')}`)
const payload = await getPayload({ config })
await payload.updateGlobal({ slug: 'announcement', data: data[S] as never })
console.log(`announcement → ${S}`)
process.exit(0)
