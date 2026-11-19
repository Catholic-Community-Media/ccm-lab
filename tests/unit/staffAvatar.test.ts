import { describe, expect, it } from 'vitest'
import { initialsOf } from '@/components/admin/account/StaffAvatar'

describe('avatar initials', () => {
  it('first and last name, else the email', () => {
    expect(initialsOf({ name: 'Mary Ann Jones' })).toBe('MJ')
    expect(initialsOf({ name: 'Christopher' })).toBe('C')
    expect(initialsOf({ email: 'johnny.hebert@catholiccommunityradio.org' })).toBe('JH')
    expect(initialsOf(null)).toBe('?')
  })
})
