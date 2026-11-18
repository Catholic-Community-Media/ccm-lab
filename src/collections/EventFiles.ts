import type { CollectionConfig } from 'payload'
import { isEventStaff } from './Events'

/** Images/flyers sent with public submissions. Staff-only: served through Payload's access-checked file route, never public. */
export const EventFiles: CollectionConfig = {
  slug: 'eventFiles',
  labels: { singular: 'Submitted file', plural: 'Submitted files' },
  admin: { group: 'Events', hidden: true },
  access: { read: isEventStaff, create: () => false, update: () => false, delete: isEventStaff },
  upload: { mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'], imageSizes: [] },
  fields: [{ name: 'event', type: 'relationship', relationTo: 'events', index: true }],
}
