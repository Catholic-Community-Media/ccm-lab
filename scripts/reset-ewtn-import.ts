// scripts/reset-ewtn-import.ts — makes the next importEwtn run due immediately.
import { getPayload } from 'payload'
import config from '@payload-config'
const payload = await getPayload({ config })
await payload.updateGlobal({ slug: 'ewtnSchedule', data: { importedAt: null } as never })
console.log('ewtnSchedule.importedAt cleared; next cron run imports.')
process.exit(0)
