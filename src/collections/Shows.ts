import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { EPISODES_TAG, SHOWS_TAG } from '@/lib/episodes/types'
import { SCHEDULE_TAG } from '@/lib/schedule/types'
import { ewtnFillEndpoint } from '@/endpoints/ewtnFill'
import { syncShowPage, syncSystemPages } from '@/lib/site/systemPages'
import { validateEwtnSlug } from '@/lib/shows/ewtnShowPage'
import { airtimeFields } from './scheduleFields'
import { airtimeOverlapHook } from '@/lib/schedule/airtimeOverlapHook'
import { PRODUCED_BY_OPTIONS, networkFor } from '@/lib/shows/producedBy'
import { toPlaylistId } from '@/lib/blocks/embeds'
import { OFF_AIR_DAYS } from '@/lib/shows/offAir'

/** Staff paste the playlist's link; only its ID is stored. */
export const normalizePlaylistField = ({ value }: { value?: unknown }) => (typeof value === 'string' && value.trim() ? (toPlaylistId(value) ?? value.trim()) : value)
export const validatePlaylistField = (v: unknown) =>
  typeof v !== 'string' || !v.trim() || toPlaylistId(v) ? true : 'That link has no playlist in it. Open the playlist on YouTube and copy its link (it contains “list=”).'

const isEwtn = (_: unknown, s: { producedBy?: string }) => s?.producedBy === 'ewtn'
const isOther = (_: unknown, s: { producedBy?: string }) => s?.producedBy === 'other'

const lightcastOnly = (_: unknown, s: { onDemandSource?: string }) => s?.onDemandSource === 'lightcast'

export const Shows: CollectionConfig = {
  slug: 'shows',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'producedBy', 'visible', 'onDemandSource', 'lastFetchedAt'] },
  access: { read: ({ req }) => (req.user ? true : { visible: { equals: true } }), create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  endpoints: [ewtnFillEndpoint],
  fields: [
    { name: 'editExtras', type: 'ui', admin: { components: { Field: '/components/admin/EditShowExtrasField#EditShowExtrasField' } } },
    { name: 'name', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { description: 'URL: /shows/<slug>' } },
    {
      name: 'producedBy', type: 'select', label: 'Produced by', required: true, options: PRODUCED_BY_OPTIONS.map((o) => ({ ...o })),
      admin: { description: 'CCM, EWTN, or another provider (pick the network below).' },
    },
    { name: 'visible', type: 'checkbox', defaultValue: true, admin: { description: 'Untick to hide a show that isn’t live yet. A hidden show’s address goes to the Shows page.' } },
    {
      name: 'keepWhenOffAir', type: 'checkbox', label: 'Keep visible when it leaves EWTN’s schedule', defaultValue: false,
      admin: { condition: (_: unknown, s: { producedBy?: string }) => s?.producedBy !== 'ccm',
        description: `Otherwise the page hides itself after ${OFF_AIR_DAYS} days off EWTN’s schedule (e.g. Advent programming) and comes back when EWTN airs it again.` },
    },
    // Set only by the nightly EWTN sync (src/lib/shows/offAir.ts).
    { name: 'lastOnEwtnAt', type: 'date', label: 'Last on EWTN’s schedule', admin: { position: 'sidebar', readOnly: true, condition: (d) => !!d?.lastOnEwtnAt, date: { pickerAppearance: 'dayOnly' } } },
    { name: 'offAirSince', type: 'date', label: 'Hidden automatically (off air)', admin: { position: 'sidebar', readOnly: true, condition: (d) => !!d?.offAirSince, date: { pickerAppearance: 'dayOnly' },
      description: 'Left EWTN’s schedule. The page comes back by itself when EWTN airs it again. Tick Visible to show it now.' } },
    { name: 'backOnAirAt', type: 'date', admin: { hidden: true } },
    { name: 'hosts', type: 'text' },
    { name: 'description', type: 'textarea' },
    { name: 'callIn', type: 'text', label: 'Call-in number', admin: { description: 'Live call-in shows only, e.g. 833-288-EWTN (3986)' } },
    { name: 'artwork', type: 'upload', relationTo: 'media', admin: { description: 'Square or 16:9 — set Artwork shape. Overrides the feed artwork.' } },
    { name: 'artworkUrl', type: 'text', admin: { readOnly: true, description: 'From the feed (set by the episodes job)' } },
    { type: 'row', fields: [
      { name: 'artworkShape', label: 'Artwork shape', type: 'select', required: true, defaultValue: 'square',
        options: [{ label: 'Square', value: 'square' }, { label: 'Wide (16:9)', value: 'wide' }],
        admin: { width: '50%', description: 'EWTN art is usually Wide.' } },
      { name: 'pageStyle', label: 'Page style', type: 'select', required: true, defaultValue: 'standard',
        options: [{ label: 'Standard', value: 'standard' }, { label: 'Local Program', value: 'local' }],
        admin: { width: '50%', description: 'Local Program: banner hero with a player (flagship shows).' } },
    ] },
    { name: 'heroBanner', label: 'Banner image', type: 'upload', relationTo: 'media',
      admin: { condition: (_, s) => s?.pageStyle === 'local', description: 'Wide photo behind the title. Empty uses the artwork.' } },
    { name: 'heroPlayer', label: 'Hero player', type: 'select', required: true, defaultValue: 'none',
      options: [{ label: 'YouTube playlist', value: 'youtube' }, { label: 'Lightcast', value: 'lightcast' }, { label: 'None', value: 'none' }],
      admin: { condition: (_, s) => s?.pageStyle === 'local', description: 'Uses the YouTube playlist ID or Lightcast VOD ID below.' } },
    {
      name: 'network', type: 'relationship', relationTo: 'networks', hasMany: false, label: 'Network',
      validate: (v: unknown, { siblingData }: { siblingData?: { producedBy?: string } }) => (siblingData?.producedBy === 'other' && !v ? 'Pick the provider' : true),
      hooks: { beforeChange: [({ siblingData, value }) => networkFor(siblingData?.producedBy, value)] },
      admin: { condition: isOther, description: 'Which provider. Pick one or add a new one.' },
    },
    {
      name: 'airtimes', type: 'array', label: 'Airtimes', labels: { singular: 'Airtime', plural: 'Airtimes' }, fields: airtimeFields,
      admin: { description: 'When this show airs. The schedule uses the show’s name and hosts. EWTN shows: their times come from EWTN’s schedule — add a row only if CCM airs it at its own time.' },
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
      admin: { condition: isEwtn, description: 'From ewtn.com/radio/shows/<slug>. Enables “Fill from EWTN” and the latest EWTN episodes.' },
    },
    { name: 'ewtnFill', type: 'ui', admin: { condition: isEwtn, components: { Field: '/components/admin/EwtnFillButton#EwtnFillButton' } } },
    { name: 'ewtnRecent', type: 'json', admin: { readOnly: true, condition: (_, s) => !!s?.ewtnSlug, description: 'Latest EWTN episodes (titles and dates), refreshed nightly' } },
    { name: 'ewtnFetchedAt', type: 'date', admin: { readOnly: true, condition: (_, s) => !!s?.ewtnSlug, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'podcastRssUrl', type: 'text', access: { read: ({ req }) => !!req.user }, admin: { condition: (_, s) => s?.onDemandSource === 'podbean' } },
    { name: 'lightcastVodId', type: 'text', admin: { condition: (_, s) => s?.onDemandSource === 'lightcast' || s?.heroPlayer === 'lightcast' } },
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
    { name: 'youtubePlaylistId', label: 'YouTube playlist', type: 'text', validate: validatePlaylistField as never,
      hooks: { beforeChange: [normalizePlaylistField] },
      admin: { description: 'Paste the playlist’s link (or its ID). Used by the Local Program hero player and YouTube episodes.' } },
    { name: 'aliases', type: 'array', admin: { description: 'Names used in the EWTN schedule (Plan 5)' }, fields: [{ name: 'alias', type: 'text', required: true }] },
    { name: 'lastFetchedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'lastError', type: 'text', access: { read: ({ req }) => !!req.user }, admin: { readOnly: true } },
  ],
  hooks: {
    beforeChange: [airtimeOverlapHook, ({ data, originalDoc, context }) => {
      // Staff changing Visible by hand takes the show out of the sync's off-air hide/restore (the sync passes context.offAirSync).
      if (context?.offAirSync || !originalDoc || data.visible === undefined || data.visible === originalDoc.visible) return data
      data.offAirSince = null
      // Re-showing a show the sync hid gives it a fresh 14 days; tick "Keep visible…" to keep it up for good.
      if (data.visible && originalDoc.offAirSince) data.lastOnEwtnAt = new Date().toISOString()
      return data
    }],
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
