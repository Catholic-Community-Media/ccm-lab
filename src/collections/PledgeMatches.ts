import type { CollectionConfig } from 'payload'
import { ValidationError } from 'payload'
import { canPledge, isPledgeStaff } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { PLEDGE_TAG } from '@/lib/pledge/types'

const revalidate = () => safeRevalidateTag(PLEDGE_TAG)
const ro = { readOnly: true }
const when = { date: { pickerAppearance: 'dayAndTime' as const, timeIntervals: 15 } }

export const PledgeMatches: CollectionConfig = {
  slug: 'pledgeMatches',
  labels: { singular: 'Matching window', plural: 'Matching windows' },
  admin: { group: 'Pledge', useAsTitle: 'sponsor', defaultColumns: ['sponsor', 'amount', 'start', 'end'], hidden: ({ user }) => !canPledge(user as never) },
  access: { read: isPledgeStaff, create: isPledgeStaff, update: isPledgeStaff, delete: isPledgeStaff },
  hooks: {
    beforeValidate: [({ data, originalDoc }) => {
      const s = data?.start ?? originalDoc?.start, e = data?.end ?? originalDoc?.end
      if (s && e && Date.parse(e) <= Date.parse(s)) throw new ValidationError({ errors: [{ path: 'end', message: 'The match must end after it starts.' }] })
      return data
    }],
    afterChange: [revalidate],
    afterDelete: [revalidate],
  },
  fields: [
    { name: 'drive', type: 'relationship', relationTo: 'pledgeDrives', required: true, index: true },
    { name: 'sponsor', type: 'text', required: true, admin: { description: 'e.g. Knights of Columbus Council 1234' } },
    { name: 'amount', label: 'Matches gifts up to ($)', type: 'number', required: true, min: 0 },
    { type: 'row', fields: [{ name: 'start', type: 'date', required: true, admin: when }, { name: 'end', type: 'date', required: true, admin: when }] },
    { name: 'override', type: 'select', defaultValue: 'auto', options: ['auto', 'on', 'off'], admin: { position: 'sidebar', ...ro } },
    { name: 'overrideUntil', type: 'date', admin: { position: 'sidebar', ...ro } },
    { name: 'overrideAt', type: 'date', admin: { position: 'sidebar', ...ro } },
    { name: 'overrideBy', type: 'text', admin: { position: 'sidebar', ...ro } },
  ],
  timestamps: true,
}
