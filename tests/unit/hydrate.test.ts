import { describe, expect, it } from 'vitest'
import { hydrateLayout } from '@/lib/blocks/hydrate'

const staff = [
  { id: 1, name: 'General Staff', people: [{ id: 10, name: 'David Dawson', title: 'President' }] },
  { id: 2, name: 'Volunteers', people: [{ id: 20, name: 'Vol A' }] },
]
const layout = (props: Record<string, unknown>, type = 'People') => ({ root: { props: {} }, content: [{ type, props: { id: 'x', ...props } }], zones: {} })

describe('hydrateLayout', () => {
  it('People gets the chosen section, or all sections', () => {
    expect(hydrateLayout(layout({ section: { id: 2, name: 'Volunteers' } }), { staff, sideNav: null }).content[0].props.sections).toEqual([staff[1]])
    expect(hydrateLayout(layout({ section: null }), { staff, sideNav: null }).content[0].props.sections).toEqual(staff)
  })
  it('SideNav gets the page navigation (null when there is none)', () => {
    const sideNav = { parent: null, items: [{ label: 'A', href: '/a', current: true }] }
    expect(hydrateLayout(layout({}, 'SideNav'), { staff, sideNav }).content[0].props.nav).toEqual(sideNav)
  })
  it('leaves other blocks alone', () => {
    const l = layout({ text: '<p>x</p>' }, 'Text')
    expect(hydrateLayout(l, { staff, sideNav: null })).toEqual(l)
  })
})
