import { describe, expect, it } from 'vitest'
import { litColor, toLitDay } from '@/lib/liturgy/format'

const item = (o: Partial<{ name: string; rank: string; colors: string[]; seasons: string[]; isOptional: boolean }>) =>
  ({ name: 'x', rank: 'WEEKDAY', colors: ['GREEN'], seasons: ['ORDINARY_TIME'], isOptional: false, ...o })

describe('toLitDay', () => {
  it('capitalises, labels and colors a weekday', () => {
    const d = toLitDay('2026-11-20', [item({ name: 'Friday of the thirty-third week of Ordinary Time' })])
    expect(d).toEqual({ date: '2026-11-20', name: 'Friday of the thirty-third week of Ordinary Time', rank: 'WEEKDAY', rankLabel: '', season: 'ORDINARY_TIME', seasonLabel: 'Ordinary Time', color: 'green', optional: [] })
  })
  it('lists optional memorials and keeps the weekday principal', () => {
    const d = toLitDay('2026-11-25', [item({ name: 'Wednesday of the thirty-fourth week of Ordinary Time' }), item({ name: 'Saint Catherine of Alexandria, Virgin and Martyr', rank: 'OPTIONAL_MEMORIAL', colors: ['RED'], isOptional: true })])
    expect(d.name).toMatch(/^Wednesday/)
    expect(d.optional).toEqual([{ name: 'Saint Catherine of Alexandria, Virgin and Martyr' }])
  })
  it('a higher rank wins even when romcal lists it second', () => {
    const d = toLitDay('2027-06-05', [item({ name: 'Immaculate Heart of the Blessed Virgin Mary', rank: 'MEMORIAL', colors: ['WHITE'] }), item({ name: 'Some Solemnity', rank: 'SOLEMNITY', colors: ['WHITE'] })])
    expect(d.name).toBe('Some Solemnity')
    expect(d.rankLabel).toBe('Solemnity')
  })
  it('lower-case romcal names get a capital; Sunday has no rank label; first color wins; last season wins', () => {
    const d = toLitDay('2026-12-13', [item({ name: 'third Sunday of Advent', rank: 'SUNDAY', colors: ['ROSE', 'PURPLE'], seasons: ['ADVENT'] })])
    expect(d).toMatchObject({ name: 'Third Sunday of Advent', rankLabel: '', color: 'rose', seasonLabel: 'Advent' })
    expect(toLitDay('2027-03-28', [item({ rank: 'SOLEMNITY', colors: ['WHITE'], seasons: ['PASCHAL_TRIDUUM', 'EASTER_TIME'] })]).seasonLabel).toBe('Easter Time')
  })
  it('maps colors (purple/black/missing → violet, gold → white)', () => {
    expect(['PURPLE', 'BLACK', undefined, 'GOLD', 'WHITE', 'RED', 'GREEN', 'ROSE'].map(litColor)).toEqual(['violet', 'violet', 'violet', 'white', 'white', 'red', 'green', 'rose'])
  })
})
