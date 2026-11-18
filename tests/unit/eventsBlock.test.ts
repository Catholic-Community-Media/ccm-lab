import { describe, expect, it } from 'vitest'
import { hydrateLayout, upcomingSpecs } from '@/lib/blocks/hydrate'
import { validateLayout } from '@/lib/blocks/layout'

const layout = { root: { props: {} }, zones: {}, content: [
  { type: 'UpcomingEvents', props: { id: 'u1', title: 'Coming up', count: 4, kind: 'ccm' } },
  { type: 'UpcomingEvents', props: { id: 'u2', title: '', count: 4, kind: 'ccm' } },
  { type: 'UpcomingEvents', props: { id: 'u3', title: '', count: 3, kind: 'all' } },
] } as never

describe('UpcomingEvents module', () => {
  it('collects distinct specs and fills items', () => {
    expect(upcomingSpecs(layout)).toEqual([{ count: 4, kind: 'ccm' }, { count: 3, kind: null }])
    const h = hydrateLayout(layout, { staff: [], sideNav: null, upcoming: { '4:ccm': [{ x: 1 }] as never, '3:all': [] } }) as unknown as { content: { props: { items: unknown[] } }[] }
    expect(h.content[0].props.items).toEqual([{ x: 1 }])
    expect(h.content[2].props.items).toEqual([])
  })
  it('validateLayout rejects bad count/kind', () => {
    const bad = { ...(layout as object), content: [{ type: 'UpcomingEvents', props: { id: 'u', title: '', count: 40, kind: 'x' } }] }
    expect(validateLayout(bad).ok).toBe(false)
  })
})
