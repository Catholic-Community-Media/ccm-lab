import { getPayload } from 'payload'
import config from '@payload-config'

// The staff list from the eCatholic "Our Amazing Staff" page (2026-11-13). Photos are uploaded by staff in the admin.
// Upserts by name, so re-running is safe; it never removes people or sections staff have added.
const SECTIONS = ['General Staff', 'Volunteers']
const OFFICE = '225.448.3754'
const STAFF = [
  { name: 'David Dawson', title: 'President & General Manager', phone: OFFICE, email: 'ddawson@catholiccommunityradio.org' },
  { name: 'Johnny Hebert', title: 'Vice-President', email: 'jhebert@catholiccommunityradio.org' },
  { name: 'Rev. Fr. Christopher J. Decker', title: 'Director of Mission', phone: OFFICE, email: 'cdecker@catholiccommunityradio.org' },
  { name: 'Jeff Blackwell', title: 'Director of Operations', phone: OFFICE, email: 'jblackwell@catholiccommunityradio.org' },
  { name: 'Gaby Smith', title: 'Director of News & Social Media, "Wake Up!" Producer', email: 'gsmith@catholiccommunityradio.org' },
  { name: 'Andy Shinskie', title: 'Director of Development & Underwriting', email: 'ashinskie@catholiccommunityradio.org' },
  { name: 'Adam Fields', title: 'Audio Director, Production & Underwriting', email: 'adam@catholiccommunityradio.org' },
]

const payload = await getPayload({ config })
const base = { overrideAccess: true, depth: 0 } as const
const sectionIds: Record<string, number> = {}
for (const name of SECTIONS) {
  const found = await payload.find({ collection: 'staffSections', where: { name: { equals: name } }, limit: 1, ...base })
  sectionIds[name] = found.docs[0]?.id ?? (await payload.create({ collection: 'staffSections', data: { name }, ...base })).id
}
let created = 0
for (const person of STAFF) {
  const found = await payload.find({ collection: 'staff', where: { name: { equals: person.name } }, limit: 1, ...base })
  if (found.docs[0]) continue // staff may have edited the row; leave it alone
  await payload.create({ collection: 'staff', data: { ...person, section: sectionIds['General Staff'], visible: true }, ...base })
  created++
}
console.log(`Staff seeded: ${SECTIONS.length} sections, ${created} people created`)
process.exit(0)
