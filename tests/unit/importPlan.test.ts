import { describe, expect, it } from 'vitest'
import { MIN_ENTRIES, isImportDue, mergeEwtnBatch } from '@/lib/schedule/importPlan'

const at = (iso: string) => Date.parse(iso)
const e = (start: string, end: string, title = 'x') => ({ start, end, title })

describe('isImportDue (2:00 AM America/Chicago)', () => {
  it('never imported → due', () => expect(isImportDue(null, at('2026-11-09T15:00:00Z'))).toBe(true))
  it('imported after today’s 2 AM → not due', () =>
    expect(isImportDue('2026-11-09T08:05:00Z', at('2026-11-09T15:00:00Z'))).toBe(false))
  it('imported yesterday, now past 2 AM CST (08:00Z) → due', () =>
    expect(isImportDue('2026-11-08T08:05:00Z', at('2026-11-09T08:30:00Z'))).toBe(true))
  it('imported yesterday, now 1:30 AM (before 2 AM) → not due', () =>
    expect(isImportDue('2026-11-08T08:05:00Z', at('2026-11-09T07:30:00Z'))).toBe(false))
})

describe('mergeEwtnBatch', () => {
  const now = at('2026-11-09T12:00:00Z')
  it('keeps recent history before the new batch, drops anything older than 8 days, new batch wins on overlap', () => {
    const prev = [
      e('2026-10-30T00:00:00Z', '2026-10-30T01:00:00Z', 'too old'),
      e('2026-11-07T00:00:00Z', '2026-11-07T01:00:00Z', 'keep'),
      e('2026-11-09T06:00:00Z', '2026-11-09T07:00:00Z', 'replaced'),
    ]
    const next = [e('2026-11-09T06:00:00Z', '2026-11-09T07:00:00Z', 'new')]
    expect(mergeEwtnBatch(prev, next, now).map((x) => x.title)).toEqual(['keep', 'new'])
  })
  it('MIN_ENTRIES guards against a broken page', () => expect(MIN_ENTRIES).toBe(50))
})
