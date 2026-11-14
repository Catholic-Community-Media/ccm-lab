import { describe, expect, it } from 'vitest'
import { buildDirectory, telHref } from '@/lib/staff/directory'

const sections = [
  { id: 1, name: 'General Staff' },
  { id: 2, name: 'Volunteers' },
  { id: 3, name: 'Board' },
]

describe('buildDirectory', () => {
  it('groups people by section in section order, keeping the people order', () => {
    const people = [
      { id: 10, name: 'Vol A', section: 2, visible: true },
      { id: 11, name: 'David', title: 'President', section: 1, visible: true },
      { id: 12, name: 'Johnny', section: { id: 1 }, visible: true },
    ]
    const d = buildDirectory(sections, people)
    expect(d.map((s) => s.name)).toEqual(['General Staff', 'Volunteers'])
    expect(d[0].people.map((p) => p.name)).toEqual(['David', 'Johnny'])
  })

  it('skips hidden people, empty sections and people without a known section', () => {
    const people = [
      { id: 1, name: 'Hidden', section: 3, visible: false },
      { id: 2, name: 'Orphan', section: 99, visible: true },
      { id: 3, name: 'Shown', section: 2, visible: true },
    ]
    expect(buildDirectory(sections, people)).toEqual([
      { id: 2, name: 'Volunteers', people: [{ id: 3, name: 'Shown' }] },
    ])
  })

  it('trims fields, drops blanks and builds contact links', () => {
    const [s] = buildDirectory(sections, [
      { id: 1, name: ' Gaby ', title: '  ', phone: '', email: ' gsmith@example.org ', section: 1, visible: true, photoUrl: '/p.jpg' },
      { id: 2, name: 'David', phone: '225.448.3754', section: 1, visible: true },
    ])
    expect(s.people[0]).toEqual({ id: 1, name: 'Gaby', email: 'gsmith@example.org', photoUrl: '/p.jpg' })
    expect(s.people[1]).toEqual({ id: 2, name: 'David', phone: '225.448.3754', tel: 'tel:2254483754' })
  })
})

describe('telHref', () => {
  it('keeps digits and a leading +', () => {
    expect(telHref('225.448.3754')).toBe('tel:2254483754')
    expect(telHref('+1 (225) 448-3754')).toBe('tel:+12254483754')
    expect(telHref('n/a')).toBeUndefined()
  })
})
