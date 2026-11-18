import { describe, expect, it } from 'vitest'
import { blockWarning } from '@/lib/blocks/warnings'

describe('blockWarning', () => {
  it('explains what is missing, in plain words', () => {
    expect(blockWarning('Image', { image: null })).toBe('Choose or upload an image.')
    expect(blockWarning('TextImage', { image: null, text: '<p>x</p>' })).toBe('Choose or upload an image.')
    expect(blockWarning('YouTube', { url: 'https://vimeo.com/1' })).toMatch(/isn’t a YouTube/)
    expect(blockWarning('Vimeo', { url: 'https://youtu.be/dQw4w9WgXcQ' })).toBe('That isn’t a Vimeo video link.')
    expect(blockWarning('LatestVideos', { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })).toMatch(/list=/)
    expect(blockWarning('GoogleMap', { place: '  ' })).toMatch(/^Type an address/)
    // Clubs sell memberships as Zeffy ticketing forms, so any Zeffy form works.
    expect(blockWarning('Donate', { formUrl: 'https://www.zeffy.com/en-US/ticketing/x' })).toBeNull()
    expect(blockWarning('Donate', { formUrl: 'https://www.zeffy.com/en-US/peer-to-peer/x' })).toMatch(/Zeffy form/)
    expect(blockWarning('Donate', { formUrl: '<div><div data-zeffy-embed data-form-url="/embed/donation-form/coffee-club"></div><script src="https://www.zeffy.com/embed/v2/zeffy-embed.js"></script></div>' })).toBeNull()
    expect(blockWarning('Donate', { formUrl: '<div data-zeffy-embed data-form-url="/embed/ticketing/coffee-club"></div>' })).toBeNull()
    expect(blockWarning('Buttons', { items: [{ label: 'Give', href: 'give' }] })).toBe('“Give” needs a link: a page like /about, or a full https:// address.')
    expect(blockWarning('Links', { items: [{ label: 'A', href: '/a' }, { label: 'B', href: '' }] })).toMatch(/^“B” needs a link/)
    expect(blockWarning('Documents', { items: [] })).toBe('Choose or upload a PDF.')
    expect(blockWarning('Documents', { items: [{ file: null }] })).toBe('Choose or upload a PDF.')
  })
  it('is quiet when the module is fine', () => {
    expect(blockWarning('YouTube', { url: 'https://youtu.be/dQw4w9WgXcQ' })).toBeNull()
    expect(blockWarning('Text', { text: '<p>x</p>' })).toBeNull()
    expect(blockWarning('TextImage', { image: { url: '/m/a.png' } })).toBeNull()
    expect(blockWarning('Buttons', { items: [{ label: 'Give', href: '/give' }] })).toBeNull()
    expect(blockWarning('Buttons', { items: [] })).toBeNull()
    expect(blockWarning('GoogleMap', { place: '11924 Sunray Ave, Baton Rouge, LA' })).toBeNull()
    expect(blockWarning('Documents', { items: [{ file: { url: '/x.pdf' } }] })).toBeNull()
  })
  it('Headline asks for an image, then a title, then a usable button link', () => {
    const img = { url: '/m/a.png' }
    expect(blockWarning('Headline', { image: null, title: 'Hi' })).toBe('Choose or upload an image.')
    expect(blockWarning('Headline', { image: img, title: '  ' })).toBe('Add a title.')
    expect(blockWarning('Headline', { image: img, title: 'Hi', buttonLabel: 'Go', buttonHref: 'give' })).toBe('“Go” needs a link: a page like /about, or a full https:// address.')
    expect(blockWarning('Headline', { image: img, title: 'Hi', buttonLabel: '', buttonHref: '' })).toBeNull()
    expect(blockWarning('Headline', { image: img, title: 'Hi', buttonLabel: 'Go', buttonHref: '/give' })).toBeNull()
  })
  it('Cards want two or more cards and a usable link wherever one was typed', () => {
    const c = (o: object = {}) => ({ title: 'A', text: '', href: '', linkLabel: 'Learn more', ...o })
    expect(blockWarning('Cards', { items: [c()] })).toMatch(/at least two cards/)
    expect(blockWarning('Cards', { items: [] })).toMatch(/at least two cards/)
    expect(blockWarning('Cards', { items: [c(), c({ title: 'B', href: 'about' })] })).toBe('“B” needs a link: a page like /about, or a full https:// address.')
    expect(blockWarning('Cards', { items: [c(), c({ title: 'B', href: '/about' })] })).toBeNull() // an empty link is fine: that card just isn't clickable
  })
})
