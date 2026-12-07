import { getPayload } from 'payload'
import config from '@payload-config'

// One-off, idempotent: show New Orleans' call signs like Baton Rouge's ("WQNO 690 AM"), per the eCatholic site.
const RENAME: Record<string, string> = { '690 AM': 'WQNO 690 AM', '101.5 FM': 'K268DR 101.5 FM' }
const payload = await getPayload({ config })
const markets = (await payload.findGlobal({ slug: 'markets' })) as { items?: { key: string; frequencies?: { label: string }[] }[] }
let changed = 0
const items = (markets.items ?? []).map((m) =>
  m.key !== 'nola'
    ? m
    : {
        ...m,
        frequencies: (m.frequencies ?? []).map((f) => {
          const to = RENAME[f.label.trim()]
          if (!to) return f
          changed++
          return { ...f, label: to }
        }),
      },
)
if (changed) await payload.updateGlobal({ slug: 'markets', data: { items } as never })
console.log(changed ? 'Market call signs updated' : 'Market call signs already set')
process.exit(0)
