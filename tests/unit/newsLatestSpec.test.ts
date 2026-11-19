import { describe, expect, it } from 'vitest'
import { hydrateLayout, latestNewsSpecs } from '@/lib/blocks/hydrate'
import { validateLayout } from '@/lib/blocks/layout'

const layout = (props: Record<string, unknown>[]) => ({ root: { props: {} }, zones: {}, content: props.map((p, i) => ({ type: 'LatestNews', props: { id: `n${i}`, ...p } })) }) as never
describe('latestNewsSpecs', () => {
  it('clamps count, splits sections, de-dupes', () => {
    expect(latestNewsSpecs(layout([{ count: 40, sections: ' gulf-coast, baton-rouge ' }, { count: 12, sections: 'gulf-coast,baton-rouge' }, {}]))).toEqual([
      { count: 12, sections: ['gulf-coast', 'baton-rouge'], key: '12:gulf-coast,baton-rouge' },
      { count: 4, sections: null, key: '4:all' },
    ])
  })
  it('hydrates items by key', () => {
    const out = hydrateLayout(layout([{ count: 4 }]), { staff: [], sideNav: null, news: { '4:all': [{ key: 'w:1' }] as never } }) as unknown as { content: { props: { items: unknown[] } }[] }
    expect(out.content[0].props.items).toEqual([{ key: 'w:1' }])
  })
  it('is a valid stored module', () => {
    expect(validateLayout({ root: { props: {} }, zones: {}, content: [{ type: 'LatestNews', props: { id: 'n', title: 'News', count: 4, sections: '' } }] }).ok).toBe(true)
  })
})
