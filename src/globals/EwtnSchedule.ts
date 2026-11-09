import type { GlobalConfig } from 'payload'
import { isAdmin, isLoggedIn } from '@/access/roles'

const ro = { readOnly: true }

export const EwtnSchedule: GlobalConfig = {
  slug: 'ewtnSchedule',
  label: 'EWTN import',
  admin: { group: 'Schedule', description: 'Imported nightly at 2:00 AM from ewtn.com/radio/schedule. Use Import EWTN now to pull it immediately (admins and editors).' },
  access: { read: isLoggedIn, update: isAdmin },
  fields: [
    {
      name: 'importNow',
      type: 'ui',
      admin: { components: { Field: { path: '/components/admin/ImportEwtnButton#ImportEwtnButton', clientProps: { reloadAfter: true } } } },
    },
    { name: 'importedAt', type: 'date', admin: { ...ro, date: { pickerAppearance: 'dayAndTime' }, description: 'Last successful import' } },
    { name: 'lastAttemptAt', type: 'date', admin: { ...ro, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'lastError', type: 'text', admin: ro },
    { name: 'consecutiveFailures', type: 'number', defaultValue: 0, admin: ro },
    { name: 'entryCount', type: 'number', admin: ro },
    { name: 'entries', type: 'json', admin: { ...ro, hidden: true } },
  ],
}
