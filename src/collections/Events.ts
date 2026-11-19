import type { Access, CollectionConfig, FieldAccess, Where } from 'payload'
import { hasRole } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { EMAIL_STATUSES } from '@/lib/forms/types'
import { US_STATES } from '@/lib/forms/limits'
import { uniqueSlug } from '@/lib/events/slug'
import { endError, repeatError } from '@/lib/events/validate'
import { contributorEventData, isContributorOnly } from '@/lib/events/ownership'
import { EVENT_STAFF, EVENT_WRITERS, EVENTS_TAG, KINDS, LIMITS, REGISTER_MODES, REPEATS, SPONSORS, STATUSES } from '@/lib/events/types'

type U = { role?: string | null } | null | undefined
const staff = (u: unknown) => hasRole(u as U, ...EVENT_STAFF)
export const isEventStaff: Access = ({ req }) => staff(req.user)
export const eventStaffField: FieldAccess = ({ req }) => staff(req.user)
export const publishedOrStaff: Access = ({ req }) => (staff(req.user) ? true : { status: { equals: 'published' } })
const writer = (u: unknown) => hasRole(u as U, ...EVENT_WRITERS)
/** Writers (incl. contributors) see every event in the admin; the public sees published ones. */
export const publishedOrWriter: Access = ({ req }) => (writer(req.user) ? true : { status: { equals: 'published' } })
/** Event staff change anything; a contributor only their own drafts. */
export const eventOwnerOrStaff: Access = ({ req }) => {
  if (staff(req.user)) return true
  if (!hasRole(req.user as U, 'contributor')) return false
  return { and: [{ createdBy: { equals: req.user!.id } }, { status: { equals: 'draft' } }] } as Where
}
const priv = { read: eventStaffField }
const ro = { readOnly: true }
type Data = Record<string, unknown>

/** beforeChange rules (pure apart from the slug lookup, so tests can drive it). */
export async function prepareEvent(i: { data: Data; originalDoc?: Data; operation: 'create' | 'update'; taken: (s: string) => Promise<boolean> }): Promise<Data> {
  const d = { ...i.data }
  const prev = i.originalDoc ?? {}
  const slug = (d.slug as string | undefined) || (prev.slug as string | undefined)
  if (!slug) {
    const title = String(d.title ?? prev.title ?? 'event')
    const names = new Set<string>()
    // Collect taken slugs lazily: uniqueSlug asks synchronously, so check candidates first.
    for (let n = 1; n <= 50; n++) {
      const candidate = uniqueSlug(title, (s) => names.has(s))
      if (!(await i.taken(candidate))) { d.slug = candidate; break }
      names.add(candidate)
    }
  } else d.slug = slug
  const status = d.status ?? prev.status
  if (status === 'published' && prev.status !== 'published') d.needsDate = false
  if ((d.repeat ?? prev.repeat) === 'none' && 'repeat' in d) { d.repeatUntil = null; d.skipDates = [] }
  if ((d.repeat ?? prev.repeat ?? 'none') !== 'none') d.annual = false
  const featured = d.featured ?? prev.featured
  if (featured && !(d.featureUntil ?? prev.featureUntil)) d.featureUntil = d.end ?? prev.end ?? null
  return d
}

const revalidate = () => safeRevalidateTag(EVENTS_TAG)

export const Events: CollectionConfig = {
  slug: 'events',
  labels: { singular: 'Event', plural: 'Events' },
  admin: { group: 'Events', useAsTitle: 'title', defaultColumns: ['title', 'start', 'kind', 'status', 'source'], hidden: ({ user }) => !writer(user) },
  access: { read: publishedOrWriter, create: ({ req }) => writer(req.user), update: eventOwnerOrStaff, delete: eventOwnerOrStaff },
  hooks: {
    beforeChange: [async ({ data: raw, originalDoc, operation, req }) => {
      let data = raw as Data
      // createdBy is set once, by the hook: who made it (empty for public submissions), never from the request.
      if (operation === 'create') data = { ...data, createdBy: req.user?.id ?? null }
      else if ('createdBy' in data) { const { createdBy: _c, ...rest } = data; data = rest }
      if (isContributorOnly(req.user as U)) data = contributorEventData(data)
      return prepareEvent({
      data, originalDoc, operation: operation as 'create' | 'update',
      taken: async (s) => (await req.payload.count({ collection: 'events', where: { and: [{ slug: { equals: s } }, ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : [])] }, overrideAccess: true, req })).totalDocs > 0,
      })
    }],
    afterChange: [revalidate],
    afterDelete: [async ({ doc, req }) => {
      revalidate()
      const file = typeof doc.submittedFile === 'object' ? doc.submittedFile?.id : doc.submittedFile
      if (file) { try { await req.payload.delete({ collection: 'eventFiles', id: file, overrideAccess: true, req }) } catch { /* already gone */ } }
    }],
  },
  fields: [
    { name: 'submitterBox', type: 'ui', admin: { components: { Field: '/components/admin/events/SubmitterBox#SubmitterBox' } } },
    { name: 'title', type: 'text', required: true, maxLength: LIMITS.title },
    { type: 'row', fields: [
      { name: 'kind', type: 'select', required: true, defaultValue: 'community', options: KINDS.map((k) => ({ ...k })), admin: { width: '50%' } },
      { name: 'status', type: 'select', required: true, defaultValue: 'draft', index: true, access: { update: eventStaffField }, options: STATUSES.map((s) => ({ ...s })), admin: { width: '50%', description: 'Only published events are on the website.' } },
    ] },
    { type: 'row', fields: [
      { name: 'start', type: 'date', required: true, index: true, admin: { width: '50%', date: { pickerAppearance: 'dayAndTime', timeIntervals: 15 } } },
      { name: 'end', type: 'date', required: true, admin: { width: '50%', date: { pickerAppearance: 'dayAndTime', timeIntervals: 15 } },
        validate: (_v: unknown, { siblingData }: { siblingData: Data }) => endError(siblingData as never) ?? true },
    ] },
    { name: 'allDay', type: 'checkbox', label: 'All day', defaultValue: false, admin: { description: 'For all-day events, End is the last day.' } },
    { type: 'row', fields: [
      { name: 'repeat', type: 'select', defaultValue: 'none', options: REPEATS.map((r) => ({ ...r })), admin: { width: '50%' } },
      { name: 'repeatUntil', type: 'date', label: 'Repeat until', admin: { width: '50%', date: { pickerAppearance: 'dayOnly' }, condition: (d) => (d.repeat ?? 'none') !== 'none' },
        validate: (_v: unknown, { siblingData }: { siblingData: Data }) => repeatError(siblingData as never) ?? true },
    ] },
    { name: 'skipDates', type: 'array', label: 'Skip these dates', admin: { condition: (d) => (d.repeat ?? 'none') !== 'none', initCollapsed: true }, fields: [{ name: 'date', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayOnly' } } }] },
    { name: 'annual', type: 'checkbox', label: 'Annual — date set each year', defaultValue: false, admin: { condition: (d) => (d.repeat ?? 'none') === 'none', description: 'After it ends it goes back to Draft (same page and link) and Home asks for next year’s date.' } },
    { name: 'location', label: 'Place', type: 'text', maxLength: LIMITS.text, admin: { description: 'e.g. St. Benilde Catholic Church. Optional: leave the location empty when there isn’t one.' } },
    { name: 'address', label: 'Street address', type: 'text', maxLength: LIMITS.text, admin: { description: 'e.g. 1901 Division Street' } },
    { type: 'row', fields: [
      { name: 'city', type: 'text', maxLength: LIMITS.text, admin: { width: '40%' } },
      { name: 'state', type: 'select', defaultValue: 'LA', options: US_STATES.map(([value, label]) => ({ value, label })), admin: { width: '35%' } },
      { name: 'zip', type: 'text', maxLength: 10, admin: { width: '25%' } },
    ] },
    { name: 'summary', type: 'textarea', maxLength: LIMITS.summary, admin: { description: 'One or two sentences for the calendar list and Home.' } },
    { name: 'description', type: 'richText' },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'submittedFile', type: 'upload', relationTo: 'eventFiles', label: 'Image or flyer sent with the submission', access: priv,
      admin: { readOnly: true, condition: (d) => !!d.submittedFile, components: { afterInput: ['/components/admin/events/UseImageButton#UseImageButton'] } } },
    { name: 'register', type: 'select', label: 'Register / tickets', defaultValue: 'link', options: REGISTER_MODES.map((r) => ({ ...r })), admin: { condition: (d) => d.kind === 'ccm' } },
    { name: 'registrationUrl', type: 'text', label: 'Website or registration link', admin: { condition: (d) => d.kind !== 'ccm' || (d.register ?? 'link') === 'link', description: 'Must start with https:// or http://. Visitors see a note that it opens another site.' } },
    { name: 'zeffyUrl', type: 'text', label: 'Zeffy ticketing link', admin: { condition: (d) => d.kind === 'ccm' && d.register === 'zeffy' } },
    { name: 'rsvpForm', type: 'relationship', relationTo: 'forms', label: 'RSVP form', admin: { condition: (d) => d.kind === 'ccm' && d.register === 'form' } },
    { name: 'moreInfoPage', type: 'relationship', relationTo: 'pages', label: 'More info page', admin: { description: 'Optional. The calendar and Home link to this page instead of the event page.' } },
    { type: 'row', fields: [
      { name: 'featured', type: 'checkbox', label: 'Feature on Home', defaultValue: false, access: { create: eventStaffField, update: eventStaffField }, admin: { width: '50%' } },
      { name: 'featureUntil', type: 'date', label: 'Feature until', access: { create: eventStaffField, update: eventStaffField }, admin: { width: '50%', condition: (d) => !!d.featured, date: { pickerAppearance: 'dayAndTime' }, description: 'Defaults to the end of the event.' } },
    ] },
    { name: 'publicLinks', type: 'ui', admin: { position: 'sidebar', components: { Field: '/components/admin/events/PublicLinks#PublicLinks' } } },
    { name: 'slug', type: 'text', unique: true, index: true, admin: { position: 'sidebar', description: 'The web address: /events/<this>. Made from the title; stays the same if you rename.' } },
    { name: 'createdBy', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar', readOnly: true } },
    { name: 'needsDate', type: 'checkbox', defaultValue: false, access: priv, admin: { position: 'sidebar', readOnly: true, condition: (d) => !!d.needsDate, description: 'Set next year’s dates, then publish.' } },
    { name: 'source', type: 'select', defaultValue: 'staff', options: [{ label: 'Staff', value: 'staff' }, { label: 'Submission', value: 'submission' }], access: priv, admin: { position: 'sidebar', readOnly: true } },
    { name: 'detachedFrom', type: 'relationship', relationTo: 'events', admin: { position: 'sidebar', readOnly: true, condition: (d) => !!d.detachedFrom, description: 'Split off a repeating event.' } },
    { name: 'submitter', type: 'group', access: priv, admin: { hidden: true }, fields: [
      { name: 'firstName', type: 'text' }, { name: 'lastName', type: 'text' }, { name: 'email', type: 'email' }, { name: 'phone', type: 'text' },
      { name: 'sponsor', type: 'select', hasMany: true, options: SPONSORS.map((s) => ({ ...s })) }, { name: 'submittedAt', type: 'date' },
    ] },
    { name: 'emailStatus', type: 'select', options: EMAIL_STATUSES.map((v) => ({ label: v, value: v })), index: true, access: priv, admin: { ...ro, hidden: true } },
    { name: 'emailError', type: 'text', access: priv, admin: { ...ro, hidden: true } },
    { name: 'emailAttempts', type: 'number', defaultValue: 0, access: priv, admin: { ...ro, hidden: true } },
  ],
  timestamps: true,
}
