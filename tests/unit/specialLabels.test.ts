import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ScheduleOverrides } from '@/collections/ScheduleOverrides'
import { SPECIAL } from '@/lib/schedule/labels'
import { buildNeedsAttention } from '@/lib/staff/attention'
import { TOOLS } from '@/lib/staff/tools'

// Internal names may keep it: camelCase identifiers (oneOffs, OneOff, oneOffChanges) and the "oneoff:" React key in attention.ts.
const stripInternal = (line: string) => line.replace(/[\w$]*[oO]neOff[\w$]*/g, '').replace(/`oneoff:/g, '')

describe('"one-off" is now "Special programming" (spec §7)', () => {
  it('admin names come from SPECIAL', () => {
    expect(ScheduleOverrides.labels).toEqual({ singular: SPECIAL.singular, plural: SPECIAL.plural })
    expect(SPECIAL.plural).toBe('Special programming')
    expect(TOOLS.oneOffChanges.label).toBe('Special programming')
    expect(TOOLS.schedule.hint).toBe('Weekly programs and special programming')
  })
  it('Needs attention calls it special programming', () => {
    const [row] = buildNeedsAttention({ pages: [], oneOffs: [{ id: 1, title: 'Thanksgiving Mass', date: '2026-11-26T00:00:00.000Z' }], ewtn: null, today: '2026-11-20', now: Date.parse('2026-11-20T18:00:00Z') })
    expect(row).toMatchObject({ title: 'Thanksgiving Mass — starts Thu, Nov 26', detail: 'Special programming' })
  })
  it('no user-visible "one-off" is left in src (comments and identifiers may keep it)', () => {
    const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(ts|tsx|css|json)$/.test(f) && !f.endsWith('payload-types.ts'))
    const hits = files.flatMap((f) => readFileSync(`src/${f}`, 'utf8').split('\n').map((line, i) => ({ f, n: i + 1, line })))
      .filter(({ line }) => /one[- ]?offs?/i.test(stripInternal(line)) && !/^\s*(\/\/|\/?\*)/.test(line))
    expect(hits.map(({ f, n, line }) => `${f}:${n}: ${line.trim()}`)).toEqual([])
  })
})
