// tests/unit/formsSubmitter.test.ts
import { describe, expect, it } from 'vitest'
import { formatAddress, submitter } from '@/lib/forms/submitter'
import type { FormDef } from '@/lib/forms/types'

const base: FormDef = { id: 1, title: 'Underwriting inquiry', fields: [
  { blockType: 'text', name: 'name', label: 'Name' }, { blockType: 'text', name: 'business', label: 'Business' },
  { blockType: 'email', name: 'email', label: 'Email' }, { blockType: 'textarea', name: 'message', label: 'Message' },
] }

describe('submitter', () => {
  it('uses the field named name, the first email field, and the first words of the longest answer', () => {
    const rows = [{ field: 'name', value: 'Jane Smith' }, { field: 'business', value: 'Smith Hardware' }, { field: 'email', value: 'jane@example.com' },
      { field: 'message', value: 'We would like to sponsor the morning show this spring and maybe more' }]
    expect(submitter(base, rows)).toEqual({ name: 'Jane Smith', email: 'jane@example.com', subject: 'We would like to sponsor the morning show…' })
  })
  it('prefers a field named subject', () => {
    const form: FormDef = { ...base, fields: [...base.fields, { blockType: 'text', name: 'Subject', label: 'Subject' }] }
    expect(submitter(form, [{ field: 'Subject', value: 'Volunteering' }, { field: 'message', value: 'long long long long long long long long long text' }]).subject).toBe('Volunteering')
  })
  it('falls back to the first text field, then "Someone"; subject falls back to the form title', () => {
    const noName: FormDef = { ...base, fields: base.fields.filter((f) => f.name !== 'name') }
    expect(submitter(noName, [{ field: 'business', value: 'Smith Hardware' }]).name).toBe('Smith Hardware')
    expect(submitter(base, [])).toEqual({ name: 'Someone', email: null, subject: 'Underwriting inquiry' })
  })
  it('formats an address on one line', () => {
    const rows = [{ field: 'mail.street', value: '1 Main St' }, { field: 'mail.line2', value: 'Apt 4' }, { field: 'mail.city', value: 'Baton Rouge' }, { field: 'mail.state', value: 'LA' }, { field: 'mail.zip', value: '70801' }]
    expect(formatAddress(rows, 'mail')).toBe('1 Main St, Apt 4, Baton Rouge, LA 70801')
    expect(formatAddress([], 'mail')).toBe('')
  })
})
