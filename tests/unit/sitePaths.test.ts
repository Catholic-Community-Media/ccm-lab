import { describe, expect, it } from 'vitest'
import { isReserved, isValidAlias, isValidUrlSegment, normalizeAlias, slugifyUrl } from '@/lib/site/paths'
import { isPublic, showsInMenu } from '@/lib/site/states'

describe('URL rules', () => {
  it('accepts lowercase hyphenated segments only', () => {
    expect(isValidUrlSegment('2023-italy-pilgrimage')).toBe(true)
    expect(isValidUrlSegment('Italy')).toBe(false)
    expect(isValidUrlSegment('a--b')).toBe(false)
    expect(isValidUrlSegment('-a')).toBe(false)
    expect(isValidUrlSegment('a/b')).toBe(false)
    expect(isValidUrlSegment('x'.repeat(81))).toBe(false)
  })
  it('aliases may have several segments', () => {
    expect(isValidAlias('italy')).toBe(true)
    expect(isValidAlias('pages/12345/coffee-club')).toBe(true)
    expect(isValidAlias('/italy')).toBe(false)
    expect(isValidAlias('pages//x')).toBe(false)
  })
  it('normalizes pasted aliases', () => {
    expect(normalizeAlias(' /Italy/ ')).toBe('italy')
    expect(normalizeAlias('https://catholiccommunityradio.org/pages/12345/coffee-club')).toBe('pages/12345/coffee-club')
  })
  it('slugifies page names', () => {
    expect(slugifyUrl('2023 Italy Pilgrimage!')).toBe('2023-italy-pilgrimage')
    expect(slugifyUrl("Mother's Day & More")).toBe('mothers-day-and-more')
  })
  it('reserves system first segments', () => {
    expect(isReserved('listen')).toBe(true)
    expect(isReserved('/calendar')).toBe(true)
    expect(isReserved('shows/wake-up')).toBe(true)
    expect(isReserved('admin')).toBe(true)
    expect(isReserved('player')).toBe(true)
    expect(isReserved('design/x')).toBe(true)
    expect(isReserved('italy')).toBe(false)
  })
})

describe('page states', () => {
  it('public = in menu or hidden; menu = in menu only', () => {
    expect(isPublic('inMenu')).toBe(true)
    expect(isPublic('hidden')).toBe(true)
    expect(isPublic('off')).toBe(false)
    expect(showsInMenu('hidden')).toBe(false)
    expect(showsInMenu('inMenu')).toBe(true)
  })
})
