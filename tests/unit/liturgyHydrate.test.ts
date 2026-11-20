import { describe, expect, it } from 'vitest'
import { hasTodayBlock, hydrateLayout } from '@/lib/blocks/hydrate'

const layout = { root: { props: {} }, content: [{ type: 'TodayInTheChurch', props: { id: 't1', heading: '' } }], zones: {} }
describe('TodayInTheChurch hydration', () => {
  it('detects the module and fills today', () => {
    expect(hasTodayBlock(layout)).toBe(true)
    const out = hydrateLayout(layout, { staff: [], sideNav: null, today: { date: '2026-11-22' } as never })
    expect(out.content[0].props.today).toEqual({ date: '2026-11-22' })
  })
  it('gives null without a day, and ignores layouts without the module', () => {
    expect(hydrateLayout(layout, { staff: [], sideNav: null }).content[0].props.today).toBeNull()
    expect(hasTodayBlock({ root: { props: {} }, content: [], zones: {} })).toBe(false)
  })
})
