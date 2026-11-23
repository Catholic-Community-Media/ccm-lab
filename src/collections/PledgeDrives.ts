import type { CollectionConfig } from 'payload'
import { ValidationError } from 'payload'
import { canPledge, editorFieldOnly, isAdmin, isEditorOrAdmin, isPledgeStaff } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { TIME_OPTIONS } from '@/lib/schedule/chicago'
import { hashPassword } from '@/lib/site/secure'
import { toDrive } from '@/lib/pledge/normalize'
import { PLEDGE_TAG } from '@/lib/pledge/types'
import { overlappingDrive } from '@/lib/pledge/validate'

type Data = Record<string, any>
const NUMBER_KEYS = ['total', 'giftCount', 'goal'] as const
const counts = (cs: unknown) => JSON.stringify(((cs as Data[]) ?? []).map((c) => [c?.name, c?.newMembers ?? 0]))
/** Stamp who/when on the numbers panel when the total, gift count, goal or a club count changed. Pure for tests. */
export function stampNumbers(data: Data, originalDoc: Data | undefined, by: string, now: string): Data {
  const changed = NUMBER_KEYS.some((k) => k in data && data[k] !== originalDoc?.[k]) || ('clubs' in data && counts(data.clubs) !== counts(originalDoc?.clubs))
  return changed ? { ...data, numbersUpdatedAt: now, numbersUpdatedBy: by } : data
}
const who = (u: unknown) => ((u as Data | null)?.name || (u as Data | null)?.email || 'Staff') as string
const revalidate = () => safeRevalidateTag(PLEDGE_TAG)
const ro = { readOnly: true }
/** Drive settings and overrides: admins and editors only. Checkbox-only pledge staff can still save the numbers. */
const EDIT = { create: editorFieldOnly, update: editorFieldOnly }
const time = (name: string, label: string, defaultValue: string) => ({ name, label, type: 'select' as const, required: true, defaultValue, options: TIME_OPTIONS })

export const PledgeDrives: CollectionConfig = {
  slug: 'pledgeDrives',
  labels: { singular: 'Pledge drive', plural: 'Pledge drives' },
  admin: { group: 'Pledge', useAsTitle: 'name', defaultColumns: ['name', 'startDate', 'endDate', 'goal', 'total'], hidden: ({ user }) => !canPledge(user as never) },
  access: { read: isPledgeStaff, create: isEditorOrAdmin, update: isPledgeStaff, delete: isAdmin },
  hooks: {
    beforeValidate: [async ({ data, originalDoc, req }) => {
      if (!data) return data
      const merged = toDrive({ ...originalDoc, ...data })
      if (!merged.startDate || !merged.endDate) return data
      if (merged.endDate < merged.startDate) throw new ValidationError({ errors: [{ path: 'endDate', message: 'The drive must end on or after its start date.' }] })
      const { docs } = await req.payload.find({ collection: 'pledgeDrives', depth: 0, limit: 200, pagination: false, overrideAccess: true })
      const clash = overlappingDrive({ id: originalDoc?.id, startDate: merged.startDate, endDate: merged.endDate }, docs.map((d) => toDrive(d as Data)))
      if (clash) throw new ValidationError({ errors: [{ path: 'startDate', message: `These dates overlap “${clash.name}”. Only one drive can run at a time.` }] })
      return data
    }],
    beforeChange: [async ({ data, originalDoc, req }) => {
      const d = { ...data }
      if (d.volunteerPasscode) { d.passcodeHash = await hashPassword(String(d.volunteerPasscode).trim()); d.volunteerPasscode = '' }
      else if (!d.passcodeHash && originalDoc?.passcodeHash) d.passcodeHash = originalDoc.passcodeHash
      return stampNumbers(d, originalDoc, who(req.user), new Date().toISOString())
    }],
    afterChange: [revalidate],
    afterDelete: [revalidate],
  },
  fields: [
    { name: 'name', access: EDIT, type: 'text', required: true, admin: { description: 'e.g. Fall 2027' } },
    { type: 'row', fields: [
      { name: 'startDate', access: EDIT, type: 'date', required: true, admin: { date: { pickerAppearance: 'dayOnly' } } },
      { name: 'endDate', access: EDIT, type: 'date', required: true, admin: { date: { pickerAppearance: 'dayOnly' } } },
    ] },
    { type: 'row', fields: [
      { name: 'goal', type: 'number', required: true, defaultValue: 25000, min: 0 },
      { name: 'total', type: 'number', defaultValue: 0, min: 0 },
      { name: 'giftCount', type: 'number', defaultValue: 0, min: 0 },
    ] },
    { name: 'zeffyUrl', access: EDIT, label: 'Zeffy donation form (link or embed code)', type: 'text', admin: { description: 'Shown on the pledge page. Leave empty to use the site’s Give now button.' } },
    { name: 'clubs', type: 'array', fields: [
      { name: 'name', access: EDIT, type: 'text', required: true },
      { name: 'zeffyUrl', access: EDIT, label: 'Zeffy join form (link or embed code)', type: 'text' },
      { name: 'newMembers', type: 'number', defaultValue: 0, min: 0 },
    ] },
    { name: 'liveBlock', access: EDIT, type: 'group', label: 'Default live block (every drive day)', fields: [{ type: 'row', fields: [time('start', 'Starts', '07:00'), time('end', 'Ends', '10:00')] }] },
    { name: 'dayOverrides', access: EDIT, label: 'Days with different live times', type: 'array', admin: { description: 'Add a day to give it its own segments. A day with no segments has no live pledge time.' }, fields: [
      { name: 'date', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayOnly' } } },
      { name: 'segments', type: 'array', fields: [{ type: 'row', fields: [time('start', 'Starts', '07:00'), time('end', 'Ends', '10:00')] }] },
    ] },
    { type: 'row', fields: [
      { name: 'phoneBr', access: EDIT, label: 'Pledge phone · Baton Rouge', type: 'text' },
      { name: 'phoneNola', access: EDIT, label: 'Pledge phone · New Orleans', type: 'text' },
    ] },
    { name: 'volunteerPasscode', access: EDIT, label: 'Volunteer passcode', type: 'text', virtual: true, admin: { description: 'Set or change the passcode for /pledge/shoutout. Leave blank to keep the current one. A new passcode signs everyone out.' } },
    { name: 'passcodeHash', type: 'text', access: { read: () => false, create: editorFieldOnly, update: editorFieldOnly }, admin: { hidden: true } },
    { type: 'row', fields: [
      { name: 'thankYou', access: EDIT, label: 'Thank You', type: 'select', defaultValue: 'auto', options: [{ label: 'Auto (for the days below after the drive)', value: 'auto' }, { label: 'On until I turn it off', value: 'on' }, { label: 'Off', value: 'off' }] },
      { name: 'thankYouDays', access: EDIT, type: 'number', defaultValue: 7, min: 0 },
    ] },
    { name: 'driveOverride', access: EDIT, type: 'select', defaultValue: 'auto', options: ['auto', 'off'], admin: { position: 'sidebar', ...ro } },
    { name: 'driveOverrideAt', access: EDIT, type: 'date', admin: { position: 'sidebar', ...ro } },
    { name: 'driveOverrideBy', access: EDIT, type: 'text', admin: { position: 'sidebar', ...ro } },
    { name: 'liveOverride', access: EDIT, type: 'select', defaultValue: 'auto', options: ['auto', 'live', 'off'], admin: { position: 'sidebar', ...ro } },
    { name: 'liveUntil', access: EDIT, type: 'date', admin: { position: 'sidebar', ...ro } },
    { name: 'liveOverrideAt', access: EDIT, type: 'date', admin: { position: 'sidebar', ...ro } },
    { name: 'liveOverrideBy', access: EDIT, type: 'text', admin: { position: 'sidebar', ...ro } },
    { name: 'numbersUpdatedAt', type: 'date', admin: { position: 'sidebar', ...ro } },
    { name: 'numbersUpdatedBy', type: 'text', admin: { position: 'sidebar', ...ro } },
  ],
  timestamps: true,
}
