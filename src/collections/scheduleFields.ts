import type { Field } from 'payload'
import { select } from 'payload/shared'
import { TIME_OPTIONS } from '@/lib/schedule/chicago'
import { daysRule, endRule, withBase } from '@/lib/schedule/validators'

export const DAY_OPTIONS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, i) => ({ label, value: String(i) }))
export const MARKET_OPTIONS = [
  { label: 'Both markets', value: 'both' },
  { label: 'Baton Rouge only', value: 'br' },
  { label: 'New Orleans only', value: 'nola' },
]

/** Shared by Special programming and show airtimes. */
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

/** One row of a show's Airtimes (Plan 9). The schedule uses the show's name and hosts, so rows carry no title. */
export const airtimeFields: Field[] = [
  { name: 'days', type: 'select', hasMany: true, required: true, options: DAY_OPTIONS, validate: withBase(select as never, daysRule) },
  {
    type: 'row',
    fields: [
      { name: 'start', type: 'select', required: true, options: TIME_OPTIONS.slice(0, 96), admin: { width: '33%' } },
      { name: 'end', type: 'select', required: true, options: TIME_OPTIONS.slice(1), validate: withBase(select as never, endRule), admin: { width: '33%', description: 'Earlier than start = runs past midnight' } },
      { name: 'market', type: 'select', required: true, defaultValue: 'both', options: MARKET_OPTIONS, admin: { width: '33%' } },
    ],
  },
  {
    type: 'row',
    fields: [
      { name: 'live', type: 'checkbox', label: 'Live', defaultValue: false },
      { name: 'video', type: 'checkbox', label: 'Video', defaultValue: false, admin: { description: 'Live video on the Watch page' } },
      { name: 'pledgeSegment', type: 'checkbox', label: 'Pledge', defaultValue: false },
      {
        name: 'encore', type: 'checkbox', label: 'Encore', defaultValue: false,
        validate: (v: unknown, { siblingData }: { siblingData?: { live?: boolean } }) => (v && siblingData?.live ? 'An airtime can’t be both Live and Encore.' : true),
      },
    ],
  },
  {
    type: 'collapsible', label: 'More', admin: { initCollapsed: true },
    fields: [{
      type: 'row',
      fields: [
        { name: 'effectiveFrom', type: 'date', admin: { width: '50%', date: { pickerAppearance: 'dayOnly' }, description: 'Optional first day' } },
        { name: 'effectiveTo', type: 'date', admin: { width: '50%', date: { pickerAppearance: 'dayOnly' }, description: 'Optional last day' } },
      ],
    }],
  },
]
