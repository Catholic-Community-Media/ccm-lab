import { describe, expect, it } from 'vitest'
import { createSaveQueue } from '@/lib/site/saveQueue'

describe('save queue', () => {
  it('after a failed save, flushes queued earlier are skipped and never re-apply the reverted change', async () => {
    let current = 'v1'
    let saved = 'v0'
    const puts: string[] = []
    const q = createSaveQueue<string>({
      getCurrent: () => current,
      put: async (v) => {
        puts.push(v)
        if (puts.length === 1) throw new Error('boom')
      },
      onSaved: (v) => { saved = v },
      onFail: () => { current = saved },
    })
    const a = q.flush()
    current = 'v2'
    const b = q.flush()
    await Promise.all([a, b])
    expect(puts).toEqual(['v2'])
    expect(current).toBe('v0')
    current = 'v3'
    await q.flush()
    expect(puts).toEqual(['v2', 'v3'])
    expect(saved).toBe('v3')
  })
  it('saves the current value when the queued flush runs', async () => {
    let current = 'a'
    const puts: string[] = []
    const q = createSaveQueue<string>({ getCurrent: () => current, put: async (v) => void puts.push(v), onSaved: () => {}, onFail: () => {} })
    const p = q.flush()
    current = 'b'
    await p
    expect(puts).toEqual(['b'])
  })
})
