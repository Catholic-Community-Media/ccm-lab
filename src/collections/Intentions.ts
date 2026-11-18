import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { EMAIL_STATUSES } from '@/lib/forms/types'
import { DEFAULT_DISPLAY, DISPLAY_CHOICES, INTENTION_STATUSES, LIMITS, PRAYER_RECENT_TAG } from '@/lib/prayer/types'

type Data = Record<string, unknown>
/** status → approved records who/when (once); going back to New clears it. Pure for tests. */
export function stampApproval(i: { data: Data; originalDoc?: Data; userId: number | null; now: string }): Data {
  const d = { ...i.data }
  if (d.status === 'approved' && i.originalDoc?.status !== 'approved') Object.assign(d, { approvedBy: i.userId, approvedAt: i.now })
  if (d.status === 'new' && i.originalDoc?.status !== 'new') Object.assign(d, { approvedBy: null, approvedAt: null })
  return d
}
const revalidate = () => safeRevalidateTag(PRAYER_RECENT_TAG)
const ro = { readOnly: true }

export const Intentions: CollectionConfig = {
  slug: 'intentions',
  labels: { singular: 'Prayer intention', plural: 'Prayer intentions' },
  // Staff use /admin/prayer; the raw list stays for admins who need it.
  admin: { group: 'Prayer', useAsTitle: 'firstName', defaultColumns: ['id', 'firstName', 'status', 'createdAt'], hidden: ({ user }) => (user as { role?: string } | null)?.role !== 'admin' },
  access: { read: isEditorOrAdmin, create: () => false, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    beforeChange: [({ data, originalDoc, req, operation }) => operation === 'update'
      ? stampApproval({ data, originalDoc, userId: (req.user?.id as number | undefined) ?? null, now: new Date().toISOString() })
      : data],
    afterChange: [revalidate],
    afterDelete: [revalidate],
  },
  fields: [
    { name: 'firstName', type: 'text', maxLength: LIMITS.name },
    { name: 'lastName', type: 'text', maxLength: LIMITS.name },
    { name: 'display', type: 'select', required: true, defaultValue: DEFAULT_DISPLAY, options: DISPLAY_CHOICES.map((c) => ({ ...c })) },
    { name: 'intention', type: 'textarea', required: true, maxLength: LIMITS.intention },
    { name: 'status', type: 'select', required: true, defaultValue: 'new', index: true, options: INTENTION_STATUSES.map((v) => ({ label: v[0].toUpperCase() + v.slice(1), value: v })) },
    { name: 'approvedBy', type: 'relationship', relationTo: 'users', admin: ro },
    { name: 'approvedAt', type: 'date', admin: ro },
    { name: 'emailSentTo', type: 'json', admin: { ...ro, hidden: true } },
    { name: 'emailStatus', type: 'select', defaultValue: 'pending', index: true, options: EMAIL_STATUSES.map((v) => ({ label: v, value: v })), admin: ro },
    { name: 'emailError', type: 'text', admin: ro },
    { name: 'emailAttempts', type: 'number', defaultValue: 0, admin: ro },
  ],
  timestamps: true,
}
