import { describe, expect, it } from 'vitest'
import type { Field } from 'payload'
import { emailAdapterFromEnv, formBuilderOptions } from '@/lib/forms/plugin'

const names = (fs: Field[]) => fs.map((f) => ('name' in f ? f.name : f.type))
const formFields = () => formBuilderOptions.formOverrides!.fields!({ defaultFields: [
  { name: 'title', type: 'text' }, { name: 'fields', type: 'blocks', blocks: [] }, { name: 'submitButtonLabel', type: 'text' },
  { name: 'confirmationType', type: 'radio', options: ['message', 'redirect'] }, { name: 'confirmationMessage', type: 'richText', admin: { condition: () => false } },
  { name: 'redirect', type: 'group', fields: [] }, { name: 'emails', type: 'array', fields: [] },
] as Field[] })

describe('form-builder options', () => {
  it('enables exactly the field types the spec lists, plus Address', () => {
    const f = formBuilderOptions.fields!
    expect(Object.entries(f).filter(([, v]) => v !== false).map(([k]) => k).sort()).toEqual(['address', 'checkbox', 'email', 'message', 'number', 'select', 'text', 'textarea'])
    expect([f.country, f.state, f.payment, f.date, f.upload]).toEqual([false, false, false, false, false])
  })
  it('drops the email templates and redirect, keeps the thank-you message always visible, adds Recipients and Keep responses for', () => {
    const fs = formFields()
    expect(names(fs)).toEqual(['title', 'fields', 'submitButtonLabel', 'confirmationType', 'confirmationMessage', 'recipients', 'keepResponses'])
    const keep = fs.find((x) => 'name' in x && x.name === 'keepResponses') as { defaultValue?: string; required?: boolean; admin?: { position?: string } }
    expect(keep).toMatchObject({ defaultValue: '1y', required: true, admin: { position: 'sidebar' } })
    const ct = fs.find((x) => 'name' in x && x.name === 'confirmationType') as { admin?: { hidden?: boolean } }
    expect(ct.admin?.hidden).toBe(true)
    const cm = fs.find((x) => 'name' in x && x.name === 'confirmationMessage') as { label?: string; admin?: { condition?: unknown } }
    expect(cm.label).toBe('Thank-you message')
    expect(cm.admin?.condition).toBeUndefined()
  })
  it('adds email status fields to submissions and closes REST create/update', () => {
    const o = formBuilderOptions.formSubmissionOverrides!
    const fs = o.fields!({ defaultFields: [{ name: 'form', type: 'relationship', relationTo: 'forms' }, { name: 'submissionData', type: 'array', fields: [] }] as Field[] })
    expect(names(fs)).toEqual(['form', 'submissionData', 'emailStatus', 'emailError', 'emailAttempts'])
    expect((o.access!.create as () => boolean)()).toBe(false)
    expect((o.access!.update as () => boolean)()).toBe(false)
  })
  it('uses Gmail SMTP only when SMTP_PASS is set', () => {
    expect(emailAdapterFromEnv({})).toBeUndefined()
    expect(emailAdapterFromEnv({ SMTP_PASS: 'x' })).toBeUndefined()
    expect(emailAdapterFromEnv({ SMTP_USER: 'website@catholiccommunityradio.org', SMTP_PASS: 'x' })).toBeDefined()
  })
})
