import { getPayload } from 'payload'
import config from '@payload-config'

// Starting local feasts (Christopher checks dates/ranks on the lab). Safe to re-run: adds only names not already there.
const SEED = [
  { name: 'Our Lady of Prompt Succor, Patroness of Louisiana', month: 1, day: 8, rank: 'solemnity', where: 'Louisiana', color: 'white' },
  { name: 'Anniversary of the Dedication of St. Joseph Cathedral', month: 9, day: 30, rank: 'feast', where: 'Diocese of Baton Rouge', color: 'white', note: 'Solemnity in the cathedral itself' },
  { name: 'Saint Martin de Porres, Religious', month: 11, day: 3, rank: 'feast', where: 'Province of New Orleans', color: 'white', note: 'Secondary patron of the Province' },
  { name: 'Blessed Francis Xavier Seelos, Priest', month: 10, day: 5, rank: 'optional', where: 'Province of New Orleans', color: 'white' },
] as const

const payload = await getPayload({ config })
let added = 0
for (const s of SEED) {
  const found = await payload.find({ collection: 'localObservances', where: { name: { equals: s.name } }, limit: 1, depth: 0 })
  if (found.totalDocs) continue
  await payload.create({ collection: 'localObservances', data: { ...s, active: true } as never })
  added++
}
console.log(`Local feasts: ${added} added`)
process.exit(0)
