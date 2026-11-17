import { describe, expect, it } from 'vitest'
import { formIds, hydrateLayout } from '@/lib/blocks/hydrate'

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
  it('LatestVideos gets the videos of its playlist (empty when unknown or the link is not a playlist)', () => {
    const videos = { PLabcdefghij: [{ videoId: 'aaaaaaaaaaa', title: 'T', publishedAt: '2026-01-01T00:00:00+00:00', thumbnail: 'https://i1.ytimg.com/x.jpg' }] }
    const ctx = { staff, sideNav: null, videos }
    expect(hydrateLayout(layout({ url: 'https://www.youtube.com/playlist?list=PLabcdefghij' }, 'LatestVideos'), ctx).content[0].props.videos).toEqual(videos.PLabcdefghij)
    expect(hydrateLayout(layout({ url: 'https://www.youtube.com/playlist?list=PLunknown0000' }, 'LatestVideos'), ctx).content[0].props.videos).toEqual([])
    expect(hydrateLayout(layout({ url: 'nonsense' }, 'LatestVideos'), ctx).content[0].props.videos).toEqual([])
  })
  it('leaves other blocks alone', () => {
    const l = layout({ text: '<p>x</p>' }, 'Text')
    expect(hydrateLayout(l, { staff, sideNav: null })).toEqual(l)
  })
})

describe('Form module data', () => {
  const layout = { root: {}, content: [
    { type: 'Form', props: { id: 'f1', form: { id: 7, title: 'General inquiry' }, heading: '' } },
    { type: 'Form', props: { id: 'f2', form: null, heading: '' } },
  ] }
  const def = { id: 7, title: 'General inquiry', fields: [], submitLabel: 'Send', thankYouHtml: '<p>Thanks</p>' }
  it('lists the picked form ids', () => expect(formIds(layout as never)).toEqual([7]))
  it('fills def from the loaded forms (null when missing)', () => {
    const out = hydrateLayout(layout as never, { staff: [], sideNav: null, forms: { 7: def } })
    expect(out.content[0].props.def).toEqual(def)
    expect(out.content[1].props.def).toBeNull()
  })
})
