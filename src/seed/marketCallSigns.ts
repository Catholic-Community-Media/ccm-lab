import { getPayload } from 'payload'
import config from '@payload-config'

// One-off, idempotent: show New Orleans' call sign like Baton Rouge's ("WQNO 690 AM"), per the eCatholic footer.
const payload = await getPayload({ config })
const markets = (await payload.findGlobal({ slug: 'markets' })) as { items?: { key: string; frequencies?: { label: string }[] }[] }
let changed = 0
const items = (markets.items ?? []).map((m) =>
  m.key !== 'nola'
    ? m
    : {
        ...m,
        frequencies: (m.frequencies ?? []).map((f) => {
          if (f.label.trim() !== '690 AM') return f
          changed++
          return { ...f, label: 'WQNO 690 AM' }
        }),
      },
)
if (changed) await payload.updateGlobal({ slug: 'markets', data: { items } as never })
console.log(changed ? 'Market call signs updated' : 'Market call signs already set')
process.exit(0)
