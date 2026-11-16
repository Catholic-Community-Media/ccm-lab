import type { CollectionConfig, Field } from 'payload'
import { select } from 'payload/shared'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { TIME_OPTIONS } from '@/lib/schedule/chicago'
import { SCHEDULE_TAG } from '@/lib/schedule/types'
import { daysRule, endRule, withBase } from '@/lib/schedule/validators'

export const DAY_OPTIONS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, i) => ({ label, value: String(i) }))
export const MARKET_OPTIONS = [
  { label: 'Both markets', value: 'both' },
  { label: 'Baton Rouge only', value: 'br' },
  { label: 'New Orleans only', value: 'nola' },
]

/** Shared by slots and one-offs. */
export const timeAndFlagFields: Field[] = [
  {
    type: 'row',
    fields: [
      { name: 'start', type: 'select', required: true, options: TIME_OPTIONS.slice(0, 96), admin: { width: '33%' } },
      { name: 'end', type: 'select', required: true, options: TIME_OPTIONS.slice(1), validate: withBase(select as never, endRule), admin: { width: '33%', description: 'Earlier than start = runs past midnight' } },
      { name: 'market', type: 'select', required: true, defaultValue: 'both', options: MARKET_OPTIONS, admin: { width: '33%' } },
    ],
  },
  { name: 'title', type: 'text', required: true, admin: { description: 'As it appears on the schedule' } },
  { name: 'show', type: 'relationship', relationTo: 'shows', admin: { description: 'Optional: links the schedule to the show page' } },
  { name: 'host', type: 'text' },
  {
    type: 'row',
    fields: [
      { name: 'live', type: 'checkbox', label: 'Live', defaultValue: false, admin: { description: 'Live broadcast (shows a Live tag on the schedule)' } },
      { name: 'video', type: 'checkbox', defaultValue: false, admin: { description: 'Live video on the Watch page (Wake Up!)' } },
      { name: 'pledgeSegment', type: 'checkbox', defaultValue: false, admin: { description: 'Pledge Drive on-air time' } },
    ],
  },
]

const expire = () => safeRevalidateTag(SCHEDULE_TAG)

export const ScheduleSlots: CollectionConfig = {
  slug: 'scheduleSlots',
  labels: { singular: 'Weekly program', plural: 'Weekly programs' },
  admin: { group: 'Schedule', useAsTitle: 'title', defaultColumns: ['title', 'days', 'start', 'end', 'market'], description: 'Local programs that repeat every week. They replace EWTN at those times.' },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  fields: [
    { name: 'days', type: 'select', hasMany: true, required: true, options: DAY_OPTIONS, validate: withBase(select as never, daysRule) },
    ...timeAndFlagFields,
    {
      type: 'row',
      fields: [
        { name: 'effectiveFrom', type: 'date', admin: { width: '50%', date: { pickerAppearance: 'dayOnly' }, description: 'Optional first day' } },
        { name: 'effectiveTo', type: 'date', admin: { width: '50%', date: { pickerAppearance: 'dayOnly' }, description: 'Optional last day' } },
      ],
    },
  ],
  hooks: { afterChange: [expire], afterDelete: [expire] },
}
