import { describe, expect, it } from 'vitest'
import { isLegacyEventSlug, resolveLegacyPath } from '@/lib/site/legacyPaths'

describe('resolveLegacyPath (old eCatholic URLs)', () => {
  it.each([
    ['about-us', '/story'],
    ['contact-us', '/contact'],
    ['ambassador-1', '/ambassador'],
    ['underwrite', '/underwriting'],
    ['saint-carlo-acutis-club', '/st-carlo-acutis-club'],
    ['fulton-sheen-circle', '/blessed-fulton-sheen-circle'],
    ['baton-rouge', '/schedule?market=br'],
    ['new-orleans', '/schedule?market=nola'],
    ['wake-up', '/shows/wake-up'],
    ['live', '/listen'],
    ['listen-live', '/listen'],
    ['carlo', '/st-carlo-acutis-club'],
    ['sheen', '/blessed-fulton-sheen-circle'],
    ['app', '/app-support'],
    ['bulletin-inserts', '/resources'],
    ['submit-an-event', '/events/submit'],
    ['johnny-hebert-gospel-reflections', '/reflections'],
  ])('maps /%s to %s', (from, to) => expect(resolveLegacyPath(from)).toBe(to))

  it('is case- and slash-insensitive', () => {
    expect(resolveLegacyPath('/About-Us/')).toBe('/story')
  })
  it('sends staff profiles, photo albums and documents to their new homes', () => {
    expect(resolveLegacyPath('people/johnny-hebert')).toBe('/staff')
    expect(resolveLegacyPath('photoalbums/april-2021-coffee-club-meet-greet')).toBe('/')
    expect(resolveLegacyPath('documents/2023/7/Bulletin%20Insert.pdf')).toBe('/resources')
  })
  it('turns old /pages/<id>/<slug> links into /<slug>', () => {
    expect(resolveLegacyPath('pages/123/our-story')).toBe('/our-story')
    expect(resolveLegacyPath('pages/123')).toBeUndefined()
  })
  it('leaves unknown paths alone (real 404)', () => {
    expect(resolveLegacyPath('no-such-page')).toBeUndefined()
    expect(resolveLegacyPath('people')).toBeUndefined()
    expect(resolveLegacyPath('')).toBeUndefined()
  })
})

describe('isLegacyEventSlug', () => {
  it('knows the old eCatholic event slugs', () => {
    expect(isLegacyEventSlug('christmas-village-12')).toBe(true)
    expect(isLegacyEventSlug('Women-of-Manresa-Retreat-3')).toBe(true)
  })
  it('does not claim new or unknown slugs', () => {
    expect(isLegacyEventSlug('lab-test-event-2026')).toBe(false)
    expect(isLegacyEventSlug('')).toBe(false)
  })
})
