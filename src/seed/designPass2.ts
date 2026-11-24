import { getPayload } from 'payload'
import config from '@payload-config'

// Plan 17: WakeUp is the first Local Program page. Christopher picks its banner and player in the walkthrough.
const payload = await getPayload({ config })
const r = await payload.find({ collection: 'shows', where: { slug: { equals: 'wake-up' } }, limit: 1, depth: 0 })
if (r.docs[0]) await payload.update({ collection: 'shows', id: r.docs[0].id, data: { pageStyle: 'local' } })
console.log(r.docs[0] ? 'wake-up → Local Program' : 'wake-up not found')
process.exit(0)
