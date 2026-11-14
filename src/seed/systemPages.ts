import { getPayload } from 'payload'
import config from '@payload-config'
import { syncSystemPages } from '@/lib/site/systemPages'

// Creates system-page rows for the built-in routes and visible shows. Safe to re-run.
const payload = await getPayload({ config })
const { created, removed } = await syncSystemPages(payload)
console.log(`System pages synced: ${created} created, ${removed} removed`)
process.exit(0)
