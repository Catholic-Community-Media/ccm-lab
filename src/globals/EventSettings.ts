import type { GlobalConfig } from 'payload'
import { isEventStaff } from '@/collections/Events'
import { safeRevalidateTag } from '@/lib/revalidate'
import { EVENTS_TAG } from '@/lib/events/types'

export const EventSettings: GlobalConfig = {
  slug: 'eventSettings',
  label: 'Event submissions settings',
  admin: { group: 'Events' },
  access: { read: isEventStaff, update: isEventStaff },
  hooks: { afterChange: [() => safeRevalidateTag(EVENTS_TAG)] },
  fields: [
    { name: 'intro', type: 'textarea', label: 'Text above the Submit an event form', defaultValue: 'Tell us about your Catholic event and we’ll add it to our community calendar.' },
    { name: 'recipients', type: 'array', label: 'Who gets submissions', labels: { singular: 'Recipient', plural: 'Recipients' },
      admin: { description: 'Everyone here gets each submission (all in To). Replies go to this list, never to the person who sent the event.' },
      fields: [{ type: 'row', fields: [{ name: 'name', type: 'text', admin: { width: '40%' } }, { name: 'email', type: 'email', required: true, admin: { width: '60%' } }] }] },
  ],
}
