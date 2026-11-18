import type { CollectionBeforeValidateHook, CollectionConfig, Field } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { SPECIAL } from '@/lib/schedule/labels'
import { SCHEDULE_TAG } from '@/lib/schedule/types'
import { validateEndDate } from '@/lib/schedule/validators'
import { timeAndFlagFields } from './scheduleFields'

const expire = () => safeRevalidateTag(SCHEDULE_TAG)

export const EWTN_ONE_OFF_TITLE = 'EWTN (local programming off)'

const airsProgram = (data: any) => data?.airs !== 'ewtn'

// The time row stays; program details (title, show, host, flags) only apply when a program airs.
const [timeRow, ...programFields] = timeAndFlagFields
const programOnly = programFields.map((f) => ({ ...f, admin: { ...(f.admin ?? {}), condition: airsProgram } }) as Field)

/** An EWTN one-off carries no program details; give it a fixed title for the admin list. */
const ewtnDefaults: CollectionBeforeValidateHook = ({ data }) => {
  if (data?.airs !== 'ewtn') return data
  return { ...data, title: EWTN_ONE_OFF_TITLE, show: null, host: null, live: false, video: false, pledgeSegment: false }
}

export const ScheduleOverrides: CollectionConfig = {
  slug: 'scheduleOverrides',
  labels: { singular: SPECIAL.singular, plural: SPECIAL.plural },
  admin: { group: 'Schedule', useAsTitle: 'title', defaultColumns: ['date', 'endDate', 'title', 'start', 'end', 'market'], description: 'A change for one day or a run of days: a special, a game, a Best of, or EWTN in place of local programs. Beats weekly slots and EWTN.' },
  defaultSort: '-date',
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  fields: [
    {
      name: 'airs', type: 'radio', label: 'What airs', required: true, defaultValue: 'program',
      options: [
        { label: 'A program', value: 'program' },
        { label: 'EWTN (local programming off)', value: 'ewtn' },
      ],
      admin: { layout: 'horizontal', description: 'EWTN: weekly slots in this window are skipped and EWTN’s schedule shows instead.' },
    },
    {
      type: 'row',
      fields: [
        { name: 'date', type: 'date', label: 'First day', required: true, index: true, admin: { width: '50%', date: { pickerAppearance: 'dayOnly' } } },
        {
          name: 'endDate', type: 'date', label: 'Last day', index: true,
          validate: (v: unknown, o: any) => validateEndDate(v, { date: o?.siblingData?.date }),
          admin: { width: '50%', date: { pickerAppearance: 'dayOnly' }, description: 'Optional: repeat every day through this date' },
        },
      ],
    },
    timeRow,
    ...programOnly,
    { name: 'prefillFromUrl', type: 'ui', admin: { components: { Field: '/components/admin/OverridePrefill#OverridePrefill' } } },
    { name: 'note', type: 'textarea', admin: { description: 'Staff only' }, access: { read: ({ req }) => !!req.user } },
  ],
  hooks: { beforeValidate: [ewtnDefaults], afterChange: [expire], afterDelete: [expire] },
}
