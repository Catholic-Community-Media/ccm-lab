import { describe, expect, it } from 'vitest'
import { validateAnswers } from '@/lib/forms/validate'
import type { FormDef } from '@/lib/forms/types'

const form: FormDef = { id: 1, title: 'General inquiry', fields: [
  { blockType: 'text', name: 'name', label: 'Name', required: true },
  { blockType: 'email', name: 'email', label: 'Email', required: true },
  { blockType: 'text', name: 'phone', label: 'Phone' },
  { blockType: 'select', name: 'market', label: 'Market', options: [{ label: 'Baton Rouge', value: 'br' }, { label: 'New Orleans', value: 'nola' }] },
  { blockType: 'checkbox', name: 'consent', label: 'OK to call', required: false },
  { blockType: 'number', name: 'count', label: 'How many' },
  { blockType: 'address', name: 'mail', label: 'Mailing address' },
  { blockType: 'message', message: {} },
  { blockType: 'textarea', name: 'message', label: 'Message', required: true },
] }
const good = { name: ' Jane Smith ', email: 'jane@example.com', phone: '', market: 'br', consent: true, count: '3', mail: { street: '1 Main St', line2: '', city: 'Baton Rouge', state: 'LA', zip: '70801' }, message: 'Hello', extra: 'dropped' }

describe('validateAnswers', () => {
  it('turns answers into trimmed rows in field order, drops empty optionals and unknown keys', () => {
    const r = validateAnswers(form, good)
    expect(r).toEqual({ ok: true, rows: [
      { field: 'name', value: 'Jane Smith' }, { field: 'email', value: 'jane@example.com' }, { field: 'market', value: 'br' },
      { field: 'consent', value: 'Yes' }, { field: 'count', value: '3' },
      { field: 'mail.street', value: '1 Main St' }, { field: 'mail.city', value: 'Baton Rouge' }, { field: 'mail.state', value: 'LA' }, { field: 'mail.zip', value: '70801' },
      { field: 'message', value: 'Hello' },
    ] })
  })
  it('stores an unticked checkbox as No', () => {
    const r = validateAnswers(form, { ...good, consent: false })
    expect(r.ok && r.rows.find((x) => x.field === 'consent')).toEqual({ field: 'consent', value: 'No' })
  })
  it('reports every problem at once with plain messages', () => {
    const r = validateAnswers(form, { name: '', email: 'not-an-email', market: 'tokyo', count: '3x', message: 'x'.repeat(10_001), mail: { street: '1 Main', city: '', state: 'ZZ', zip: '7080' } })
    expect(r).toEqual({ ok: false, errors: {
      name: 'Please fill this in.',
      email: 'Please enter a valid email address.',
      market: 'Please choose one of the options.',
      count: 'Please enter a number.',
      message: 'Please keep this under 10,000 characters.',
      'mail.city': 'Please fill this in.',
      'mail.state': 'Please choose a state.',
      'mail.zip': 'Please enter a 5-digit ZIP code.',
    } })
  })
  it('limits short text to 500 characters', () => {
    const r = validateAnswers(form, { ...good, phone: 'x'.repeat(501) })
    expect(r).toEqual({ ok: false, errors: { phone: 'Please keep this under 500 characters.' } })
  })
  it('an optional address may be left empty, but a started one must be complete', () => {
    expect(validateAnswers(form, { ...good, mail: { street: '', line2: '', city: '', state: 'LA', zip: '' } }).ok).toBe(true)
    expect(validateAnswers(form, { ...good, mail: undefined }).ok).toBe(true)
  })
  it('a required address must be filled; ZIP+4 is accepted', () => {
    const req: FormDef = { ...form, fields: [{ blockType: 'address', name: 'mail', label: 'Address', required: true }] }
    expect(validateAnswers(req, {})).toEqual({ ok: false, errors: { mail: 'Please complete the address.' } })
    expect(validateAnswers(req, { mail: { street: '1 Main', city: 'BR', state: 'LA', zip: '70801-1234' } }).ok).toBe(true)
  })
  it('a required checkbox must be ticked', () => {
    const req: FormDef = { ...form, fields: [{ blockType: 'checkbox', name: 'agree', label: 'I agree', required: true }] }
    expect(validateAnswers(req, { agree: false })).toEqual({ ok: false, errors: { agree: 'Please tick this box.' } })
  })
  it('rejects non-object input and non-string values', () => {
    expect(validateAnswers(form, null)).toEqual({ ok: false, errors: { _form: 'Something went wrong. Please try again.' } })
    expect(validateAnswers(form, { ...good, name: { a: 1 } })).toMatchObject({ ok: false, errors: { name: 'Please fill this in.' } })
  })
  it('rejects addresses with characters outside a mailbox name', () => {
    expect(validateAnswers(form, { ...good, email: 'a b@example.com' })).toMatchObject({ ok: false })
    expect(validateAnswers(form, { ...good, email: 'jane@example.com?cc=x@y.z' })).toMatchObject({ ok: false })
  })
})
