import { getPayload } from 'payload'
import config from '@payload-config'
import { addDays, chicagoParts, weekdayOf } from '@/lib/schedule/chicago'

const payload = await getPayload({ config })
const wakeUp = (await payload.find({ collection: 'shows', where: { slug: { equals: 'wake-up' } }, limit: 1 })).docs[0]

const slot = { title: 'Wake Up!', show: wakeUp?.id, days: ['1', '2', '3', '4', '5'], start: '07:00', end: '08:00', market: 'both', live: true, video: true, pledgeSegment: false }
const existing = await payload.find({ collection: 'scheduleSlots', where: { title: { equals: 'Wake Up!' } }, limit: 1 })
if (existing.docs[0]) await payload.update({ collection: 'scheduleSlots', id: existing.docs[0].id, data: slot as never })
else await payload.create({ collection: 'scheduleSlots', data: slot as never })

// Sample NOLA-only one-off on the coming Saturday, 10:00–11:00 AM.
let d = chicagoParts(Date.now()).ymd
while (weekdayOf(d) !== 6) d = addDays(d, 1)
const sampleTitle = 'Sample: Archdiocese of New Orleans special (lab)'
const sample = await payload.find({ collection: 'scheduleOverrides', where: { title: { equals: sampleTitle } }, limit: 1 })
const one = { date: `${d}T12:00:00.000Z`, start: '10:00', end: '11:00', market: 'nola', title: sampleTitle, note: 'Lab sample from the seed; delete freely.', live: false, video: false, pledgeSegment: false }
if (sample.docs[0]) await payload.update({ collection: 'scheduleOverrides', id: sample.docs[0].id, data: one as never })
else await payload.create({ collection: 'scheduleOverrides', data: one as never })

console.log(`Schedule seeded: Wake Up! weekly slot + NOLA sample on ${d}`)
process.exit(0)
