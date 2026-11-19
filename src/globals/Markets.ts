import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { validateMarketItems } from '@/lib/markets'
import { safeRevalidate } from '@/lib/revalidate'

export const Markets: GlobalConfig = {
  slug: 'markets',
  label: 'Radio markets & streams',
  access: { read: () => true, update: isEditorOrAdmin },
  fields: [
    {
      name: 'items',
      label: 'Markets',
      type: 'array',
      minRows: 1,
      maxRows: 2,
      validate: (value: unknown) => validateMarketItems(value, { minRows: 1, maxRows: 2 }),
      admin: { initCollapsed: false },
      fields: [
        { name: 'key', type: 'select', required: true, options: [{ label: 'Baton Rouge', value: 'br' }, { label: 'New Orleans', value: 'nola' }] },
        { name: 'name', type: 'text', required: true },
        { name: 'frequencies', type: 'array', fields: [{ name: 'label', type: 'text', required: true }] },
        { name: 'streamUrl', label: 'Stream URL (direct HTTPS)', type: 'text', required: true },
        { name: 'metadataUrl', label: 'Now-playing metadata URL', type: 'text' },
        { name: 'backupPlayerUrl', label: 'Backup player URL', type: 'text', required: true },
        { name: 'pledgePhone', label: 'Pledge phone number', type: 'text' },
      ],
    },
    {
      name: 'music',
      label: 'Music stream (overflowFM)',
      type: 'group',
      admin: { description: 'A music-only stream offered as a third station in the player. It has no schedule, so the player shows its name and line instead of “On now”.' },
      fields: [
        { name: 'enabled', label: 'Show it in the player', type: 'checkbox', defaultValue: true },
        { type: 'row', fields: [
          { name: 'name', type: 'text', defaultValue: 'overflowFM', admin: { width: '40%' } },
          { name: 'tagline', label: 'Line under the name', type: 'text', defaultValue: 'Contemporary Catholic & Sacred Music Mix', admin: { width: '60%' } },
        ] },
        { name: 'streamUrl', label: 'Stream URL (direct HTTPS)', type: 'text', defaultValue: 'https://ccr.streamguys1.com/overflow',
          validate: (v: unknown) => !v || /^https:\/\/\S+$/.test(String(v)) || 'Must start with https://' },
        { name: 'artwork', label: 'Logo / artwork', type: 'upload', relationTo: 'media', admin: { description: 'Square works best. Shown in the player and on Listen Live.' } },
      ],
    },
  ],
  hooks: { afterChange: [() => safeRevalidate('/')] },
}
