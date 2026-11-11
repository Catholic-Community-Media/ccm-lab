import { describe, expect, it } from 'vitest'
import { matchShow, normalizeTitle } from '@/lib/schedule/matchShow'
import type { ShowRef } from '@/lib/schedule/types'

const shows: ShowRef[] = [
  { slug: 'take-2', name: 'Take 2 with Jerry & Debbie', aliases: [], visible: true },
  { slug: 'son-rise', name: 'Son Rise Morning Show', aliases: ['The Son Rise Morning Show'], visible: true },
  { slug: 'rosary-hunt', name: 'Rosary with the Men of Hunt Correctional Center', aliases: [], visible: true },
]

describe('normalizeTitle', () => {
  it('folds case, &, w/, punctuation and a leading "the"', () => {
    expect(normalizeTitle('Take 2 w/Jerry & Debbie')).toBe(normalizeTitle('Take 2 with Jerry and Debbie'))
    expect(normalizeTitle('The Journey Home')).toBe('journey home')
    expect(normalizeTitle("Fr. Spitzer's Universe")).toBe('fr spitzers universe')
  })
})

describe('matchShow', () => {
  it('matches on name then aliases, after normalization', () => {
    expect(matchShow('Take 2 w/Jerry & Debbie', shows)?.slug).toBe('take-2')
    expect(matchShow('The Son Rise Morning Show', shows)?.slug).toBe('son-rise')
  })
  it('no partial matches', () => expect(matchShow('Holy Rosary', shows)).toBeUndefined())
})
