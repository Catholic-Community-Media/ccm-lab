import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import { buildSheet } from './sheet'
import type { FormDef, PublicField, PublicForm, StoredSubmission } from './types'

export type { PublicField, PublicForm } from './types'
export { FORMS_TAG } from './types'

const toHtml = (data: unknown) => (data && typeof data === 'object' && 'root' in data ? convertLexicalToHTML({ data: data as never }) : '')

/** What the public Form module needs (no recipients, nothing private). */
export const getPublicForms = unstable_cache(
  async (ids: number[]): Promise<Record<number, PublicForm>> => {
    if (ids.length === 0) return {}
    const payload = await getPayload({ config })
    const { docs } = await payload.find({ collection: 'forms', where: { id: { in: ids } }, depth: 0, limit: ids.length, overrideAccess: true })
    const site = (await payload.findGlobal({ slug: 'siteSettings', depth: 0, overrideAccess: true })) as { contactPhone?: string | null }
    return Object.fromEntries((docs as unknown as (FormDef & { confirmationMessage?: unknown })[]).map((f) => [f.id, {
      id: f.id,
      title: f.title,
      submitLabel: f.submitButtonLabel || 'Send',
      thankYouHtml: toHtml(f.confirmationMessage) || '<p>Thank you — we’ll be in touch soon.</p>',
      contactPhone: site.contactPhone || undefined,
      fields: (f.fields ?? []).map((x): PublicField => (x.blockType === 'message' ? { blockType: 'message', html: toHtml(x.message) } : x)),
    }]))
  },
  ['public-forms-v1'],
  { tags: ['forms'], revalidate: 3600 },
)

/** Responses view data (staff only; callers check the role). Up to 2,000 newest submissions for the chosen form. */
export async function getResponsesData(formId: number | null) {
  const payload = await getPayload({ config })
  const { docs: forms } = await payload.find({ collection: 'forms', depth: 0, limit: 200, sort: 'title', overrideAccess: true, select: { title: true } })
  const counts = await Promise.all(forms.map((f) => payload.count({ collection: 'form-submissions', where: { form: { equals: f.id } }, overrideAccess: true })))
  const list = forms.map((f, i) => ({ id: f.id as number, title: f.title as string, count: counts[i].totalDocs }))
  let chosen = formId != null && list.some((f) => f.id === formId) ? formId : null
  if (chosen == null) {
    const newest = await payload.find({ collection: 'form-submissions', depth: 0, limit: 1, sort: '-createdAt', overrideAccess: true, select: { form: true } })
    const f = newest.docs[0]?.form
    chosen = (typeof f === 'object' && f ? (f as { id: number }).id : (f as number | undefined)) ?? list[0]?.id ?? null
  }
  if (chosen == null) return { forms: list, formId: null, sheet: null }
  const [form, subs] = await Promise.all([
    payload.findByID({ collection: 'forms', id: chosen, depth: 0, overrideAccess: true }),
    payload.find({ collection: 'form-submissions', where: { form: { equals: chosen } }, depth: 0, limit: 2000, sort: '-createdAt', overrideAccess: true }),
  ])
  return { forms: list, formId: chosen, sheet: buildSheet(form as unknown as FormDef, subs.docs as unknown as StoredSubmission[]) }
}
