import { describe, expect, it } from 'vitest'
import { importNowDecision } from '@/lib/schedule/importNow'

const now = Date.parse('2026-11-09T15:00:00Z')
const ago = (s: number) => new Date(now - s * 1000).toISOString()

describe('importNowDecision', () => {
  it('401 without a user', () => expect(importNowDecision(null, null, now)).toEqual({ status: 401 }))
  it.each(['volunteer', 'events'])('403 for %s', (role) => expect(importNowDecision({ role }, null, now)).toEqual({ status: 403 }))
  it.each(['admin', 'editor'])('lets %s go when never attempted', (role) => expect(importNowDecision({ role }, undefined, now)).toEqual({ status: 'go' }))
  it('429 within 60 s of the last attempt', () => {
    expect(importNowDecision({ role: 'admin' }, ago(10), now)).toEqual({ status: 429 })
    expect(importNowDecision({ role: 'editor' }, ago(59), now)).toEqual({ status: 429 })
  })
  it('go at 60 s and later, and for an unparseable timestamp', () => {
    expect(importNowDecision({ role: 'admin' }, ago(60), now)).toEqual({ status: 'go' })
    expect(importNowDecision({ role: 'admin' }, ago(3600), now)).toEqual({ status: 'go' })
    expect(importNowDecision({ role: 'admin' }, 'nope', now)).toEqual({ status: 'go' })
  })
})
