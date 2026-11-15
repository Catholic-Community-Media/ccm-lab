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
    expect(blockWarning('Donate', { formUrl: 'https://www.zeffy.com/en-US/ticketing/x' })).toMatch(/donation form/)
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
})
