import { describe, expect, it } from 'vitest'
import { canEditEvent, contributorEventData } from '@/lib/events/ownership'

const me = { id: 7, role: 'contributor' }
describe('contributor event rules', () => {
  it('a contributor edits only their own drafts', () => {
    expect(canEditEvent(me, { status: 'draft', createdBy: 7 })).toBe(true)
    expect(canEditEvent(me, { status: 'draft', createdBy: { id: 7 } })).toBe(true)
    expect(canEditEvent(me, { status: 'draft', createdBy: 8 })).toBe(false)
    expect(canEditEvent(me, { status: 'published', createdBy: 7 })).toBe(false)
  })
  it('event staff edit anything; others nothing', () => {
    expect(canEditEvent({ id: 1, role: 'events' }, { status: 'published', createdBy: 9 })).toBe(true)
    expect(canEditEvent({ id: 1, role: 'volunteer' }, { status: 'draft', createdBy: 1 })).toBe(false)
    expect(canEditEvent(null, { status: 'draft' })).toBe(false)
  })
  it('a contributor save is always a draft and never featured', () => {
    expect(contributorEventData({ title: 'x', status: 'published', featured: true, featureUntil: '2027-01-01' })).toEqual({ title: 'x', status: 'draft' })
  })
})
