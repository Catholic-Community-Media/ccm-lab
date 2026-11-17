import 'server-only'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import type { FormDef, PublicField, PublicForm } from './types'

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
