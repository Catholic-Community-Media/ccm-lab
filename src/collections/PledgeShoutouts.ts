import type { CollectionConfig } from 'payload'
import { canPledge, hasRole, isPledgeStaff } from '@/access/roles'
import { stampApproval } from '@/collections/Intentions'
import { safeRevalidateTag } from '@/lib/revalidate'
import { ANON_LABEL, LIMITS, PLEDGE_TAG, SHOUTOUT_STATUSES, TIER_LABEL, TIERS } from '@/lib/pledge/types'

const revalidate = () => safeRevalidateTag(PLEDGE_TAG)
const ro = { readOnly: true }

export const PledgeShoutouts: CollectionConfig = {
  slug: 'pledgeShoutouts',
  labels: { singular: 'Shout-out', plural: 'Shout-outs' },
  // Staff use /admin/pledge; the raw list stays for admins.
  admin: { group: 'Pledge', useAsTitle: 'firstName', defaultColumns: ['firstName', 'place', 'tier', 'status', 'createdAt'], hidden: ({ user }) => !hasRole(user as never, 'admin') },
  access: { read: isPledgeStaff, create: isPledgeStaff, update: isPledgeStaff, delete: isPledgeStaff },
  hooks: {
    beforeChange: [({ data, originalDoc, req, operation }) => {
      const userId = (req.user?.id as number | undefined) ?? null
      const now = new Date().toISOString()
      // Staff-typed shout-outs are approved as they're saved; volunteer ones (no user, endpoint) arrive as New.
      if (operation === 'create') return req.user && canPledge(req.user as never) ? { ...data, status: 'approved', approvedBy: userId, approvedAt: now } : { ...data, status: 'new' }
      return stampApproval({ data, originalDoc, userId, now })
    }],
    afterChange: [revalidate],
    afterDelete: [revalidate],
  },
  fields: [
    { name: 'drive', type: 'relationship', relationTo: 'pledgeDrives', required: true, index: true },
    { name: 'firstName', type: 'text', required: true, maxLength: LIMITS.name },
    { name: 'place', label: 'City or parish', type: 'text', maxLength: LIMITS.place },
    { name: 'tier', type: 'select', required: true, defaultValue: 'none', options: TIERS.map((t) => ({ label: TIER_LABEL[t], value: t })) },
    { name: 'club', label: 'Joined club', type: 'text' },
    { name: 'note', label: 'Note for on air', type: 'textarea', maxLength: LIMITS.note },
    { name: 'anonymous', label: ANON_LABEL, type: 'checkbox', defaultValue: false },
    { name: 'status', type: 'select', required: true, defaultValue: 'new', index: true, options: SHOUTOUT_STATUSES.map((v) => ({ label: v[0].toUpperCase() + v.slice(1), value: v })) },
    { name: 'approvedBy', type: 'relationship', relationTo: 'users', admin: ro },
    { name: 'approvedAt', type: 'date', admin: ro },
  ],
  timestamps: true,
}
