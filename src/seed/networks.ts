import { getPayload } from 'payload'
import config from '@payload-config'

const NETWORKS = [
  { name: 'EWTN', slug: 'ewtn', attributionName: 'EWTN Global Catholic Radio', website: 'https://www.ewtn.com/radio' },
  { name: 'Ave Maria Radio', slug: 'ave-maria-radio', website: 'https://avemariaradio.net/' },
]

const payload = await getPayload({ config })
for (const n of NETWORKS) {
  const existing = await payload.find({ collection: 'networks', where: { slug: { equals: n.slug } }, limit: 1, depth: 0 })
  if (existing.docs[0]) await payload.update({ collection: 'networks', id: existing.docs[0].id, data: n })
  else await payload.create({ collection: 'networks', data: n })
}
console.log(`Networks seeded (${NETWORKS.length})`)
process.exit(0)
