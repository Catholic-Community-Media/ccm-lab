// scripts/import-ics.ts — imports an .ics export (e.g. eCatholic's calendar) as draft Community events.
// Dry run (default; no database):  ICS_FILE=path/to/file.ics npx tsx scripts/import-ics.ts
// Create them on the host:         ICS_FILE=… APPLY=1 npx payload run scripts/import-ics.ts
// APPLY skips any event that already exists with the same title and start, so running it twice is safe.
import { readFileSync } from 'node:fs'
import { parseIcs, planImport } from '../src/lib/events/icsImport'
import { chicagoParts } from '../src/lib/schedule/chicago'

const file = process.env.ICS_FILE
if (!file) {
  console.error('Set ICS_FILE to the .ics file.')
  process.exit(1)
}
const today = chicagoParts(Date.now()).ymd
const { rows, merged, skipped } = planImport(parseIcs(readFileSync(file, 'utf8')), today)

const when = (iso: string, allDay: boolean) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', dateStyle: 'medium', ...(allDay ? {} : { timeStyle: 'short' }) }).format(new Date(iso))
const REPEAT = { none: '', weekly: 'weekly', monthlyWeekday: 'monthly (same weekday)', monthlyDate: 'monthly (same date)' } as const

console.log(`${rows.length} events to create (all Draft, Community) from ${file}\n`)
rows.forEach(({ data: d, notes }, i) => {
  const time = d.allDay ? `${when(d.start, true)}${d.end !== d.start ? ` – ${when(d.end, true)}` : ''} (all day)` : `${when(d.start, false)} – ${when(d.end, false).split(', ').at(-1)}`
  const rep = d.repeat === 'none' ? '' : `, ${REPEAT[d.repeat]} until ${d.repeatUntil!.slice(0, 10)}${d.skipDates ? `, skipping ${d.skipDates.map((s) => s.date.slice(0, 10)).join(', ')}` : ''}`
  console.log(`${String(i + 1).padStart(2)}. ${d.title}\n    ${time}${rep}${d.location ? `\n    at ${d.location}` : ''}${d.registrationUrl ? `\n    link ${d.registrationUrl}` : ''}`)
  for (const n of notes) console.log(`    • ${n}`)
})
if (merged.length) console.log(`\nCombined:\n${merged.map((m) => `  ${m}`).join('\n')}`)
if (skipped.length) console.log(`\nLeft out:\n${skipped.map((m) => `  ${m}`).join('\n')}`)

if (process.env.APPLY !== '1') {
  console.log('\nDry run: nothing was created. Run with APPLY=1 (via npx payload run) to create them.')
  process.exit(0)
}

const { getPayload } = await import('payload')
const { default: config } = await import('@payload-config')
const { textToLexical } = await import('../src/lib/events/submission')
const payload = await getPayload({ config })
let created = 0
for (const { data } of rows) {
  const dup = await payload.count({ collection: 'events', where: { and: [{ title: { equals: data.title } }, { start: { equals: data.start } }] }, overrideAccess: true })
  if (dup.totalDocs) { console.log(`exists, skipped: ${data.title} (${data.start})`); continue }
  await payload.create({ collection: 'events', data: { ...data, description: data.description ? textToLexical(data.description) : undefined } as never, overrideAccess: true })
  created++
}
console.log(`\nCreated ${created} draft events. Review them in Events, set CCM events to CCM, add locations, then publish.`)
process.exit(0)
