import { describe, expect, it } from 'vitest'
import { ROLES, canPledge, canRunDrive } from '@/access/roles'
import { stampNumbers } from '@/collections/PledgeDrives'
import { buildStaffNav } from '@/lib/staff/nav'
import { canUse } from '@/lib/staff/tools'

describe('Pledge drive access (a toggle, not a role)', () => {
  it('admins and editors always; anyone else only with the checkbox', () => {
    expect(ROLES).not.toContain('pledge')
    expect(canPledge({ role: 'admin' })).toBe(true)
    expect(canPledge({ role: 'editor' })).toBe(true)
    expect(canPledge({ role: 'volunteer' })).toBe(false)
    expect(canPledge({ role: 'volunteer', pledgeAccess: true })).toBe(true)
    expect(canPledge(null)).toBe(false)
  })
  it('only admins and editors run the drive; the checkbox alone does not', () => {
    expect(canRunDrive({ role: 'editor' })).toBe(true)
    expect(canRunDrive({ role: 'volunteer', pledgeAccess: true })).toBe(false)
  })
  it('the tool and sidebar follow the checkbox; nothing else about the role changes', () => {
    expect(canUse('volunteer', 'pledge')).toBe(false)
    expect(canUse('volunteer', 'pledge', { pledgeAccess: true })).toBe(true)
    expect(canUse('editor', 'pledge')).toBe(true)
    const ids = (flags?: { pledgeAccess?: boolean }) => buildStaffNav('volunteer', flags).flatMap((s) => s.links.map((l) => l.id))
    expect(ids({ pledgeAccess: true })).toEqual([...ids(), 'pledge'])
    expect(ids()).not.toContain('pledge')
  })
})

describe('stampNumbers', () => {
  const orig = { total: 100, giftCount: 2, goal: 25000, clubs: [{ name: 'Coffee Club', newMembers: 1 }] }
  it('stamps who/when only when a number changed', () => {
    expect(stampNumbers({ ...orig, total: 150 }, orig, 'Christopher', '2027-10-05T14:00:00.000Z')).toMatchObject({ numbersUpdatedBy: 'Christopher', numbersUpdatedAt: '2027-10-05T14:00:00.000Z' })
    expect(stampNumbers({ ...orig, clubs: [{ name: 'Coffee Club', newMembers: 2 }] }, orig, 'C', 'T')).toMatchObject({ numbersUpdatedBy: 'C' })
    expect(stampNumbers({ ...orig, name: 'x' }, orig, 'C', 'T')).not.toHaveProperty('numbersUpdatedBy')
  })
})
