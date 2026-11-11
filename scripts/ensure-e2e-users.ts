// scripts/ensure-e2e-users.ts — creates/refreshes admin/editor/events test users for the admin e2e + role checks.
// Upserts the users and resets their password every run.
// Run: E2E_PASSWORD=... npx payload run scripts/ensure-e2e-users.ts   (dev DB only)
import { getPayload } from 'payload'
import config from '@payload-config'
// Guard: dev only. Never prints the URI.
if (process.env.NODE_ENV === 'production') throw new Error('Refusing to run with NODE_ENV=production')
// Neon hostnames carry the compute endpoint id, not the branch id, so the dev branch (br-blue-rain-bdezkl4g)
// is recognised by its dev endpoint id (ep-patient-rice-bdpyc286).
const DEV_MARKERS = ['br-blue-rain-bdezkl4g', 'ep-patient-rice-bdpyc286']
if (!DEV_MARKERS.some((m) => (process.env.DATABASE_URI ?? '').includes(m))) throw new Error('Refusing to run: DATABASE_URI is not the dev branch')
const password = process.env.E2E_PASSWORD
if (!password) throw new Error('Set E2E_PASSWORD')
const payload = await getPayload({ config })
for (const role of ['admin', 'editor', 'events'] as const) {
  const email = `e2e-${role}@example.test`
  const found = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, overrideAccess: true })
  const data = { email, password, role, name: `E2E ${role}` } as never
  if (found.docs[0]) await payload.update({ collection: 'users', id: found.docs[0].id, data, overrideAccess: true })
  else await payload.create({ collection: 'users', data, overrideAccess: true })
  console.log('ok', email)
}
process.exit(0)
