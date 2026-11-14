import { describe, expect, it } from 'vitest'
import { FIXED_SYSTEM_PAGES, planSystemPages } from '@/lib/site/systemPages'

describe('planSystemPages', () => {
  it('creates missing fixed routes and visible shows, hidden by default', () => {
    const plan = planSystemPages([{ id: 1, route: '/', source: 'fixed' }], [
      { id: 10, slug: 'wake-up', name: 'Wake Up!', visible: true },
      { id: 11, slug: 'stub', name: 'Stub', visible: false },
    ])
    expect(plan.create.map((c) => c.route)).toEqual([...FIXED_SYSTEM_PAGES.slice(1).map((f) => f.route), '/shows/wake-up'])
    expect(plan.create.find((c) => c.route === '/shows/wake-up')).toMatchObject({ menuLabel: 'Wake Up!', state: 'hidden', source: 'show', show: 10 })
    expect(plan.remove).toEqual([])
  })
  it('removes rows for hidden or deleted shows and follows slug changes', () => {
    const plan = planSystemPages(
      [...FIXED_SYSTEM_PAGES.map((f, i) => ({ id: 100 + i, route: f.route, source: 'fixed' })),
       { id: 2, route: '/shows/old-slug', source: 'show', show: 10 },
       { id: 3, route: '/shows/gone', source: 'show', show: 99 },
       { id: 4, route: '/shows/stub', source: 'show', show: 11 }],
      [{ id: 10, slug: 'new-slug', name: 'Renamed', visible: true }, { id: 11, slug: 'stub', name: 'Stub', visible: false }],
    )
    expect(plan.create).toEqual([])
    expect(plan.update).toEqual([{ id: 2, route: '/shows/new-slug' }])
    expect(plan.remove.sort()).toEqual([3, 4])
  })
  it('removes an orphaned show row (show nulled by the FK) and frees its route for a new show', () => {
    const plan = planSystemPages(
      [...FIXED_SYSTEM_PAGES.map((f, i) => ({ id: 100 + i, route: f.route, source: 'fixed' })),
       { id: 5, route: '/shows/reused', source: 'show', show: null },
       { id: 6, route: '/shows/other', source: 'show' }],
      [{ id: 20, slug: 'reused', name: 'Reused', visible: true }],
    )
    expect(plan.remove.sort()).toEqual([5, 6])
    expect(plan.create).toEqual([expect.objectContaining({ route: '/shows/reused', source: 'show', show: 20 })])
  })
})
