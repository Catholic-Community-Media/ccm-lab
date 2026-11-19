import { describe, expect, it } from 'vitest'
import { localFor } from '@/lib/liturgy/local'

const rows = [
  { name: 'Anniversary of the Dedication of St. Joseph Cathedral', month: 9, day: 30, rank: 'feast', where: 'Diocese of Baton Rouge', color: 'white', note: 'Solemnity in the cathedral itself', active: true },
  { name: 'Leap', month: 2, day: 29, rank: 'memorial', where: 'Louisiana', active: true },
  { name: 'Off', month: 9, day: 30, rank: 'feast', where: 'Louisiana', active: false },
]

describe('localFor', () => {
  it('matches month/day, labels rank, ignores inactive', () => {
    expect(localFor(rows, '2027-09-30')).toEqual([{ name: 'Anniversary of the Dedication of St. Joseph Cathedral', where: 'Diocese of Baton Rouge', rankLabel: 'Feast', color: 'white', note: 'Solemnity in the cathedral itself' }])
  })
  it('Feb 29 only in leap years; unknown color → null', () => {
    expect(localFor(rows, '2028-02-29')).toEqual([{ name: 'Leap', where: 'Louisiana', rankLabel: 'Memorial', color: null, note: '' }])
    expect(localFor(rows, '2027-03-01')).toEqual([])
  })
})
