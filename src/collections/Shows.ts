import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { EPISODES_TAG, SHOWS_TAG } from '@/lib/episodes/types'
import { SCHEDULE_TAG } from '@/lib/schedule/types'
import { ewtnFillEndpoint } from '@/endpoints/ewtnFill'
import { syncShowPage, syncSystemPages } from '@/lib/site/systemPages'
import { validateEwtnSlug } from '@/lib/shows/ewtnShowPage'

const isNational = (_: unknown, s: { kind?: string }) => s?.kind === 'national'

const lightcastOnly = (_: unknown, s: { onDemandSource?: string }) => s?.onDemandSource === 'lightcast'

export const Shows: CollectionConfig = {
  slug: 'shows',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'kind', 'visible', 'onDemandSource', 'lastFetchedAt'] },
  access: { read: ({ req }) => (req.user ? true : { visible: { equals: true } }), create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  endpoints: [ewtnFillEndpoint],
  fields: [
    { name: 'editExtras', type: 'ui', admin: { components: { Field: '/components/admin/EditShowExtrasField#EditShowExtrasField' } } },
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
      name: 'network', type: 'relationship', relationTo: 'networks', hasMany: false, label: 'Network',
      admin: { condition: isNational, description: 'Who produces this program. Leave empty for EWTN. Pick another or add a new one.' },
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
      admin: { condition: isNational, description: 'From ewtn.com/radio/shows/<slug>. Enables “Fill from EWTN” and the latest EWTN episodes.' },
    },
    { name: 'ewtnFill', type: 'ui', admin: { condition: isNational, components: { Field: '/components/admin/EwtnFillButton#EwtnFillButton' } } },
    { name: 'ewtnRecent', type: 'json', admin: { readOnly: true, condition: (_, s) => !!s?.ewtnSlug, description: 'Latest EWTN episodes (titles and dates), refreshed nightly' } },
    { name: 'ewtnFetchedAt', type: 'date', admin: { readOnly: true, condition: (_, s) => !!s?.ewtnSlug, date: { pickerAppearance: 'dayAndTime' } } },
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
    afterChange: [async ({ doc, req }) => {
      safeRevalidateTag(SHOWS_TAG); safeRevalidateTag(EPISODES_TAG); safeRevalidateTag(SCHEDULE_TAG)
      try { await syncShowPage(req.payload, doc.id, { req }) } catch (e) { req.payload.logger.error(`systemPages sync failed for show ${doc.id}: ${e instanceof Error ? e.message : e}`) }
    }],
    // showExtras.show is required, so the extras go first (the FK would otherwise try to null it).
    beforeDelete: [async ({ id, req }) => {
      await req.payload.delete({ collection: 'showExtras', where: { show: { equals: id } }, req, overrideAccess: true })
    }],
    afterDelete: [async ({ id, req }) => {
      safeRevalidateTag(SHOWS_TAG); safeRevalidateTag(EPISODES_TAG); safeRevalidateTag(SCHEDULE_TAG)
      try { await syncSystemPages(req.payload, { req }) } catch (e) { req.payload.logger.error(`systemPages sync failed for show ${id}: ${e instanceof Error ? e.message : e}`) }
    }],
  },
}
