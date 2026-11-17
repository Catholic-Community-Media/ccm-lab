// Shapes of the form-builder plugin's documents as this app uses them (no React, no Payload imports).
export type BaseField = { name: string; label?: string | null; required?: boolean | null; width?: number | null }
export type FormField =
  | (BaseField & { blockType: 'text' | 'textarea' | 'email' | 'number'; defaultValue?: string | null })
  | (BaseField & { blockType: 'select'; options?: { label: string; value: string }[] | null; defaultValue?: string | null })
  | (BaseField & { blockType: 'checkbox'; defaultValue?: boolean | null })
  | (BaseField & { blockType: 'address' })
  | { blockType: 'message'; message?: unknown; name?: undefined }
export type InputField = Exclude<FormField, { blockType: 'message' }>
export type FormDef = { id: number; title: string; fields: FormField[]; recipients?: { email: string }[] | null; submitButtonLabel?: string | null }
/** One stored answer (the plugin's submissionData row). Address parts are stored as `<name>.street|line2|city|state|zip`. */
export type SubmissionRow = { field: string; value: string }
export const EMAIL_STATUSES = ['pending', 'sent', 'failed', 'skipped', 'notConfigured'] as const
export type EmailStatus = (typeof EMAIL_STATUSES)[number]
export type StoredSubmission = { id: number; createdAt: string; form: number | { id: number }; submissionData: SubmissionRow[]; emailStatus?: EmailStatus | null; emailError?: string | null; emailAttempts?: number | null }
export const isInput = (f: FormField): f is InputField => f.blockType !== 'message'
export const ADDRESS_PARTS = ['street', 'line2', 'city', 'state', 'zip'] as const
export type AddressPart = (typeof ADDRESS_PARTS)[number]
/** Cache tag for public form data (revalidated by the forms collection hooks). */
export const FORMS_TAG = 'forms'

export type PublicField = Exclude<FormField, { blockType: 'message' }> | { blockType: 'message'; html: string }
/** What the public Form module needs (no recipients, nothing private). */
export type PublicForm = { id: number; title: string; fields: PublicField[]; submitLabel: string; thankYouHtml: string; contactPhone?: string }
