import { describe, expect, it } from 'vitest'
import { ewtnShowUrl, validateEwtnSlug } from '@/lib/shows/ewtnShowPage'

describe('ewtnSlug', () => {
  it('accepts EWTN slugs and empty', () => {
    expect(validateEwtnSlug('called-to-communion')).toBe(true)
    expect(validateEwtnSlug('')).toBe(true)
    expect(validateEwtnSlug(null)).toBe(true)
  })
  it('rejects URLs and odd characters', () => {
    expect(validateEwtnSlug('https://www.ewtn.com/radio/shows/x')).toMatch(/slug/)
    expect(validateEwtnSlug('Called To Communion')).toMatch(/slug/)
  })
  it('builds the EWTN show URL', () => expect(ewtnShowUrl('called-to-communion')).toBe('https://www.ewtn.com/radio/shows/called-to-communion'))
})
