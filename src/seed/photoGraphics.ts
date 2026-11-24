import { getPayload } from 'payload'
import config from '@payload-config'

// Starting tags and credit presets (Christopher edits them in Photo graphics). Safe to re-run: only fills empty lists.
const payload = await getPayload({ config })
const g = (await payload.findGlobal({ slug: 'photoGraphics', depth: 0, overrideAccess: true })) as { tags?: unknown[]; credits?: unknown[] }
const data: Record<string, unknown> = {}
if (!g.tags?.length) data.tags = [{ text: 'Breaking', color: 'red' }, { text: 'Live', color: 'red' }, { text: 'Update', color: 'navy' }, { text: 'Exclusive', color: 'gold' }]
if (!g.credits?.length) data.credits = [{ text: 'Courtesy CNS Photo' }, { text: 'CCM Photo' }, { text: 'Photo: Diocese of Baton Rouge' }]
if (Object.keys(data).length) await payload.updateGlobal({ slug: 'photoGraphics', data: data as never, overrideAccess: true })
console.log(`Photo graphics: seeded ${Object.keys(data).join(', ') || 'nothing (already set)'}`)
process.exit(0)
