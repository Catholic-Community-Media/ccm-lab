// One-time export of Lectionary citations from Ordo (LAN) → src/data/lectionary.json. Re-runnable.
// Run: npx tsx scripts/export-lectionary.ts   (ORDO_URL defaults to http://moonunitalpha.local:4175)
import { writeFileSync } from 'node:fs'
import { toEntry, type LectionaryEntry, type OrdoDay } from '../src/lib/liturgy/exportTransform'

const ORDO = process.env.ORDO_URL ?? 'http://moonunitalpha.local:4175'
const out: Record<string, LectionaryEntry> = {}
let skipped = 0
for (let y = 2026; y <= 2030; y++) {
  for (let m = 1; m <= 12; m++) {
    if (y === 2026 && m < 11) continue
    const from = `${y}-${String(m).padStart(2, '0')}-01`
    const to = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)
    const res = await fetch(`${ORDO}/api/ordo?from=${from}&to=${to}`)
    if (!res.ok) throw new Error(`${from}: HTTP ${res.status}`)
    for (const d of (await res.json()) as OrdoDay[]) {
      const e = toEntry(d)
      if (e) out[d.date] = e
      else skipped++
    }
    await new Promise((r) => setTimeout(r, 300)) // gentle on MoonUnitAlpha
  }
}
writeFileSync('src/data/lectionary.json', JSON.stringify(out) + '\n')
console.log(`wrote ${Object.keys(out).length} days, skipped ${skipped}`)
