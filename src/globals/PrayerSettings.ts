import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { DAILY_TIME_OPTIONS, DEFAULT_DAILY_TIME } from '@/lib/prayer/daily'

export const PrayerSettings: GlobalConfig = {
  slug: 'prayerSettings',
  label: 'Prayer settings',
  admin: { group: 'Prayer', description: 'Who gets prayer intentions by email, and when. Intentions are deleted after 90 days; copies already emailed are not affected.' },
  access: { read: isEditorOrAdmin, update: isEditorOrAdmin },
  fields: [
    { name: 'pauseAll', type: 'checkbox', label: 'Pause all prayer emails', defaultValue: false,
      admin: { description: 'Stops every prayer email (each new intention, the daily list, Email this list). Intentions are still saved.' } },
    { type: 'row', fields: [
      { name: 'dailyOn', type: 'checkbox', label: 'Send the daily list', defaultValue: true },
      { name: 'dailyTime', type: 'select', label: 'Daily list time (Central)', defaultValue: DEFAULT_DAILY_TIME, required: true, options: DAILY_TIME_OPTIONS.map((o) => ({ ...o })) },
    ] },
    { name: 'dailyLastSentAt', type: 'date', label: 'Last daily list covered up to', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'dailyLastResult', type: 'text', label: 'Last daily list', admin: { readOnly: true } },
    {
      name: 'recipients', type: 'array', label: 'Recipients', labels: { singular: 'Recipient', plural: 'Recipients' },
      admin: { description: 'Each person gets their own email; nobody sees the other addresses. Only people with a staff login see the Approve button.' },
      fields: [
        { type: 'row', fields: [
          { name: 'name', type: 'text', label: 'Name', admin: { width: '40%' } },
          { name: 'email', type: 'email', label: 'Email', required: true, admin: { width: '60%' } },
        ] },
        { type: 'row', fields: [
          { name: 'eachNew', type: 'checkbox', label: 'Each new intention', defaultValue: true },
          { name: 'daily', type: 'checkbox', label: 'Daily list', defaultValue: true },
          { name: 'paused', type: 'checkbox', label: 'Paused', defaultValue: false },
        ] },
      ],
    },
  ],
}
