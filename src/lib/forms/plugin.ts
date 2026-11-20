import type { Block, Field } from 'payload'
import type { PluginConfig as FormBuilderPluginConfig } from '@payloadcms/plugin-form-builder/types'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { isEditorOrAdmin } from '@/access/roles'
import { safeRevalidateTag } from '@/lib/revalidate'
import { KEEP_DEFAULT, KEEP_OPTIONS } from './retention'
import { EMAIL_STATUSES, FORMS_TAG } from './types'

/** Address field type (spec §3): one block, rendered as Street / Line 2 / City / State / ZIP. */
export const addressBlock: Block = {
  slug: 'address',
  labels: { singular: 'Address', plural: 'Address fields' },
  fields: [
    { type: 'row', fields: [
      { name: 'name', type: 'text', required: true, label: 'Name (lowercase, no spaces)', admin: { width: '50%' } },
      { name: 'label', type: 'text', label: 'Label', admin: { width: '50%' } },
    ] },
    { name: 'width', type: 'number', label: 'Field width (percentage)' },
    { name: 'required', type: 'checkbox', label: 'Required' },
  ],
}

const named = (f: Field, n: string) => 'name' in f && f.name === n
const DROPPED = ['emails', 'redirect']

export const formBuilderOptions: FormBuilderPluginConfig = {
  fields: {
    text: true, textarea: true, email: true, number: true, select: true, checkbox: true, message: true,
    address: addressBlock as never,
    country: false, state: false, payment: false, date: false, upload: false,
  },
  formOverrides: {
    admin: { group: 'Forms', useAsTitle: 'title', description: 'Forms for any page (add one with the Form module in the Page editor).' },
    access: { read: isEditorOrAdmin, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
    hooks: { afterChange: [() => safeRevalidateTag(FORMS_TAG)], afterDelete: [() => safeRevalidateTag(FORMS_TAG)] },
    fields: ({ defaultFields }) => [
      ...defaultFields.filter((f) => !DROPPED.some((n) => named(f, n))).map((f): Field => {
        // Only "message" confirmations: keep the radio (the plugin reads it) but hide it, and show the message unconditionally.
        if (named(f, 'confirmationType')) return { ...f, defaultValue: 'message', admin: { ...(f.admin ?? {}), hidden: true } } as Field
        if (named(f, 'confirmationMessage')) {
          const { condition: _c, ...admin } = (f.admin ?? {}) as Record<string, unknown>
          return { ...f, label: 'Thank-you message', localized: false, admin: { ...admin, description: 'Shown in place of the form after someone sends it.' } } as Field
        }
        return f
      }),
      {
        name: 'recipients', type: 'array', label: 'Recipients', labels: { singular: 'Recipient', plural: 'Recipients' },
        admin: { description: 'Everyone here gets each submission by email (all in To). Replies go to this list, never to the person who filled out the form.' },
        fields: [{ name: 'email', type: 'email', required: true }],
      },
      {
        name: 'keepResponses', type: 'select', label: 'Keep responses for', required: true, defaultValue: KEEP_DEFAULT,
        options: KEEP_OPTIONS.map((o) => ({ ...o })),
        admin: { position: 'sidebar', description: 'Older responses are deleted automatically. The emails in Gmail aren’t affected.' },
      },
    ],
  },
  formSubmissionOverrides: {
    admin: { group: 'Forms', defaultColumns: ['id', 'form', 'emailStatus', 'createdAt'] },
    access: { read: isEditorOrAdmin, delete: isEditorOrAdmin, create: () => false, update: () => false },
    fields: ({ defaultFields }) => [
      ...defaultFields,
      { name: 'emailStatus', type: 'select', defaultValue: 'pending', options: EMAIL_STATUSES.map((v) => ({ label: v, value: v })), admin: { readOnly: true }, index: true },
      { name: 'emailError', type: 'text', admin: { readOnly: true } },
      { name: 'emailAttempts', type: 'number', defaultValue: 0, admin: { readOnly: true } },
    ],
  },
}

/** Google Workspace SMTP as website@ (spec §4); undefined → Payload's console adapter (lab without the app password). */
export const smtpConfigured = (env: Record<string, string | undefined>): boolean => !!(env.SMTP_USER && env.SMTP_PASS)

export function emailAdapterFromEnv(env: Record<string, string | undefined>) {
  const { SMTP_USER: user, SMTP_PASS: pass } = env
  if (!user || !pass) return undefined
  return nodemailerAdapter({
    defaultFromAddress: user,
    defaultFromName: 'Catholic Community Media',
    // Short timeouts so a slow SMTP server is an ordinary failure (the cron retries), never a stuck visitor.
    transportOptions: { host: 'smtp.gmail.com', port: 587, secure: false, requireTLS: true, connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000, auth: { user, pass } },
  })
}
