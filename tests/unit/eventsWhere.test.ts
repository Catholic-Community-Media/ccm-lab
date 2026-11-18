import { describe, expect, it } from 'vitest'
import { mapQuery, whereFull, whereLines, whereShort } from '@/lib/events/where'

const benilde = { location: 'St. Benilde Catholic Church', address: '1901 Division Street', city: 'Metairie', state: 'LA', zip: '70001' }

describe('event where', () => {
  it('place, street address and city each have their own line on the event page', () => {
    expect(whereLines(benilde)).toEqual(['St. Benilde Catholic Church', '1901 Division Street', 'Metairie, LA 70001'])
  })
  it('lists show the place and city; the calendar file gets everything', () => {
    expect(whereShort(benilde)).toBe('St. Benilde Catholic Church, Metairie')
    expect(whereFull(benilde)).toBe('St. Benilde Catholic Church, 1901 Division Street, Metairie, LA 70001')
  })
  it('the map uses the street address when there is one, else the place', () => {
    expect(mapQuery(benilde)).toBe('1901 Division Street, Metairie, LA 70001')
    expect(mapQuery({ ...benilde, address: '' })).toBe('St. Benilde Catholic Church, Metairie, LA 70001')
  })
  it('no location at all is fine: nothing to show, no map; a lone default state is not a location', () => {
    const none = { location: '', address: null, city: '', state: 'LA', zip: '' }
    expect(whereLines(none)).toEqual([])
    expect(whereShort(none)).toBe('')
    expect(whereFull(none)).toBe('')
    expect(mapQuery(none)).toBeNull()
  })
})
