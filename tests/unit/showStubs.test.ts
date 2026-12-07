import { describe, expect, it } from 'vitest'
import { planStubs, slugify, uniqueSlug } from '@/lib/shows/stubs'

const e = (title: string, host?: string) => ({ start: '2026-11-09T19:00:00Z', end: '2026-11-09T20:00:00Z', title, host })
const dir = [{ slug: 'called-to-communion', name: 'Called to Communion' }]

describe('slugify / uniqueSlug', () => {
  it('makes URL slugs', () => {
    expect(slugify("Fr. Spitzer's Universe")).toBe('fr-spitzers-universe')
    expect(slugify('Take 2 with Jerry & Debbie')).toBe('take-2-with-jerry-and-debbie')
  })
  it('avoids taken slugs', () => expect(uniqueSlug('holy-rosary', new Set(['holy-rosary', 'holy-rosary-2']))).toBe('holy-rosary-3'))
})

describe('planStubs', () => {
  it('one hidden stub per unmatched title, with first host and EWTN slug when the directory has it', () => {
    const shows = [{ slug: 'wake-up', name: 'Wake Up!', aliases: [], visible: true }]
    const r = planStubs([e('Called to Communion', 'Dr. David Anders'), e('Called to Communion'), e('Holy Rosary'), e('Wake Up!')], shows, new Set(['wake-up']), dir)
    expect(r).toEqual([
      { name: 'Called to Communion', slug: 'called-to-communion', hosts: 'Dr. David Anders', ewtnSlug: 'called-to-communion' },
      { name: 'Holy Rosary', slug: 'holy-rosary' },
    ])
  })
  it('nothing to do when everything matches (hidden shows count as matched)', () => {
    expect(planStubs([e('Holy Rosary')], [{ slug: 'holy-rosary', name: 'Holy Rosary', aliases: [], visible: false }], new Set(), dir)).toEqual([])
  })
})

describe('planStubs: one stub per show, whatever EWTN calls it', () => {
  const at = (title: string) => ({ start: '2026-12-01T10:00:00Z', end: '2026-12-01T11:00:00Z', title })
  it('collapses spellings that match the same show, naming it by the most used one and keeping the others as aliases', () => {
    const entries = [at('Take 2 with Jerry & Debbie'), at('Take 2 with Jerry & Debbie'), at('Take 2 w/Jerry & Debbie'), at('The Son Rise Morning Show'), at('Son Rise Morning Show'), at('Son Rise Morning Show')]
    const plans = planStubs(entries, [], new Set(), [])
    expect(plans.map((p) => [p.name, p.aliases ?? []]).sort()).toEqual([
      ['Son Rise Morning Show', ['The Son Rise Morning Show']],
      ['Take 2 with Jerry & Debbie', ['Take 2 w/Jerry & Debbie']],
    ])
  })
})
