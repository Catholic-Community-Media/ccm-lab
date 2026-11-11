import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { EPISODES_TAG, SHOWS_TAG } from '@/lib/episodes/types'
import { SCHEDULE_TAG } from '@/lib/schedule/types'
import { ewtnFillEndpoint } from '@/endpoints/ewtnFill'
import { validateEwtnSlug } from '@/lib/shows/ewtnShowPage'

const isNational = (_: unknown, s: { kind?: string }) => s?.kind === 'national'
const isEwtnShow = (_: unknown, s: { kind?: string; network?: string }) => s?.kind === 'national' && (s?.network ?? 'ewtn') === 'ewtn'
const isOtherNetwork = (_: unknown, s: { kind?: string; network?: string }) => s?.kind === 'national' && s?.network === 'other'

const lightcastOnly = (_: unknown, s: { onDemandSource?: string }) => s?.onDemandSource === 'lightcast'

export const Shows: CollectionConfig = {
  slug: 'shows',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'kind', 'visible', 'onDemandSource', 'lastFetchedAt'] },
  access: { read: ({ req }) => (req.user ? true : { visible: { equals: true } }), create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  endpoints: [ewtnFillEndpoint],
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { description: 'URL: /shows/<slug>' } },
    { name: 'visible', type: 'checkbox', defaultValue: true, admin: { description: 'Untick to hide a show that isn’t live yet' } },
    { name: 'hosts', type: 'text' },
    { name: 'description', type: 'textarea' },
    { name: 'callIn', type: 'text', label: 'Call-in number', admin: { description: 'Live call-in shows only, e.g. 833-288-EWTN (3986)' } },
    { name: 'artwork', type: 'upload', relationTo: 'media', admin: { description: 'Square. Overrides the feed artwork.' } },
    { name: 'artworkUrl', type: 'text', admin: { readOnly: true, description: 'From the feed (set by the episodes job)' } },
    { name: 'kind', type: 'select', required: true, defaultValue: 'local', options: ['local', 'national'] },
    {
      name: 'network', type: 'select', label: 'Network', defaultValue: 'ewtn',
      options: [{ label: 'EWTN', value: 'ewtn' }, { label: 'Ave Maria Radio', value: 'ave-maria' }, { label: 'Other', value: 'other' }],
      admin: { condition: isNational, description: 'Who produces this program. Used for the attribution line; EWTN-only features apply to EWTN shows.' },
    },
    {
      name: 'networkName', type: 'text', label: 'Network name',
      validate: (v: unknown, { siblingData }: { siblingData?: { kind?: string; network?: string } }) =>
        siblingData?.kind === 'national' && siblingData?.network === 'other' && !String(v ?? '').trim() ? 'Enter the network name' : true,
      admin: { condition: isOtherNetwork, description: 'e.g. Relevant Radio' },
    },
    { name: 'onDemandSource', type: 'select', required: true, defaultValue: 'none', options: ['podbean', 'lightcast', 'youtube', 'none'] },
    {
      name: 'externalUrl',
      type: 'text',
      validate: (v: unknown) => (!v || /^https:\/\/\S+$/.test(String(v)) ? true : 'Must be empty or an https:// URL'),
      admin: { description: 'National shows: link out. Local: archive link (e.g. Podbean)' },
    },
    {
      name: 'ewtnSlug', type: 'text', label: 'EWTN show slug', validate: validateEwtnSlug,
      admin: { condition: isEwtnShow, description: 'From ewtn.com/radio/shows/<slug>. Enables “Fill from EWTN” and the latest EWTN episodes.' },
    },
    { name: 'ewtnFill', type: 'ui', admin: { condition: isEwtnShow, components: { Field: '/components/admin/EwtnFillButton#EwtnFillButton' } } },
    { name: 'ewtnRecent', type: 'json', admin: { readOnly: true, condition: (_, s) => !!s?.ewtnSlug && (s?.network ?? 'ewtn') === 'ewtn', description: 'Latest EWTN episodes (titles and dates), refreshed nightly' } },
    { name: 'ewtnFetchedAt', type: 'date', admin: { readOnly: true, condition: (_, s) => !!s?.ewtnSlug && (s?.network ?? 'ewtn') === 'ewtn', date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'podcastRssUrl', type: 'text', access: { read: ({ req }) => !!req.user }, admin: { condition: (_, s) => s?.onDemandSource === 'podbean' } },
    { name: 'lightcastVodId', type: 'text', admin: { condition: lightcastOnly } },
    {
      name: 'mysteries',
      type: 'array',
      admin: { condition: lightcastOnly, description: 'Rosary only' },
      fields: [
        { name: 'set', type: 'select', required: true, options: ['joyful', 'sorrowful', 'glorious', 'luminous'] },
        { name: 'lightcastItemId', type: 'text', required: true },
        { name: 'audioUrl', type: 'text', admin: { description: 'Only if Lightcast provides a playable audio URL (spike 4)' } },
      ],
    },
    { name: 'youtubePlaylistId', type: 'text' },
    { name: 'aliases', type: 'array', admin: { description: 'Names used in the EWTN schedule (Plan 5)' }, fields: [{ name: 'alias', type: 'text', required: true }] },
    { name: 'lastFetchedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'lastError', type: 'text', access: { read: ({ req }) => !!req.user }, admin: { readOnly: true } },
  ],
  hooks: {
    afterChange: [() => { safeRevalidateTag(SHOWS_TAG); safeRevalidateTag(EPISODES_TAG); safeRevalidateTag(SCHEDULE_TAG) }],
    afterDelete: [() => { safeRevalidateTag(SHOWS_TAG); safeRevalidateTag(EPISODES_TAG); safeRevalidateTag(SCHEDULE_TAG) }],
  },
}
