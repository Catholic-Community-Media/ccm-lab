import { describe, expect, it } from 'vitest'
import { composeEmail, responsesHref } from '@/lib/forms/email'
import type { FormDef } from '@/lib/forms/types'

const form: FormDef = { id: 7, title: 'Underwriting inquiry', recipients: [{ email: 'a@catholiccommunityradio.org' }, { email: 'b@catholiccommunityradio.org' }], fields: [
  { blockType: 'text', name: 'name', label: 'Name' }, { blockType: 'email', name: 'email', label: 'Email' },
  { blockType: 'address', name: 'mail', label: 'Mailing address' }, { blockType: 'checkbox', name: 'call', label: 'OK to call' },
  { blockType: 'text', name: 'phone', label: 'Phone' }, { blockType: 'textarea', name: 'message', label: 'Message' },
] }
const rows = [{ field: 'name', value: 'Jane <b>Smith</b>' }, { field: 'email', value: 'jane@example.com' }, { field: 'mail.street', value: '1 Main St' },
  { field: 'mail.city', value: 'Baton Rouge' }, { field: 'mail.state', value: 'LA' }, { field: 'mail.zip', value: '70801' }, { field: 'call', value: 'Yes' },
  { field: 'message', value: 'Spring sponsorship\nfor the morning show' }]

describe('composeEmail', () => {
  const e = composeEmail({ form, rows, id: 123, siteUrl: 'http://lab.test' })!
  it('sends to every recipient and points Reply-To at the same list, never the submitter', () => {
    expect(e.to).toEqual(['a@catholiccommunityradio.org', 'b@catholiccommunityradio.org'])
    expect(e.replyTo).toEqual(e.to)
    expect([...e.to, ...e.replyTo]).not.toContain('jane@example.com')
  })
  it('builds a threaded one-line subject without line breaks', () => {
    expect(e.subject).toBe('[CCM Underwriting inquiry] Jane <b>Smith</b> — Spring sponsorship for the morning show (#123)')
    expect(e.subject).not.toMatch(/[\r\n]/)
  })
  it('flattens CR/LF header injection in the subject', () => {
    const evil = composeEmail({ form, rows: [{ field: 'name', value: 'x\r\nBcc: a@b.c' }, { field: 'email', value: 'jane@example.com' }], id: 1 })!
    expect(evil.subject).not.toMatch(/[\r\n]/)
    expect(evil.subject).toContain('x Bcc: a@b.c')
    const evilForm = { ...form, title: 'T\r\nBcc: z@z.z' }
    expect(composeEmail({ form: evilForm, rows, id: 1 })!.subject).not.toMatch(/[\r\n]/)
  })
  it('drops recipients with CR/LF or that are not valid addresses', () => {
    const bad = { ...form, recipients: [{ email: 'ok@x.org' }, { email: 'a@x.org\r\nBcc: z@z.z' }, { email: 'not-an-email' }] }
    const m = composeEmail({ form: bad, rows, id: 1 })!
    expect(m.to).toEqual(['ok@x.org'])
    expect(m.replyTo).toEqual(['ok@x.org'])
    expect(composeEmail({ form: { ...form, recipients: [{ email: 'nope' }] }, rows, id: 1 })).toBeNull()
  })
  it('puts a Reply-to button addressed to the submitter with Re: subject', () => {
    expect(e.html).toContain(`href="mailto:jane@example.com?subject=${encodeURIComponent(`Re: ${e.subject}`)}"`)
    expect(e.html).toContain('Reply to Jane &lt;b&gt;Smith&lt;/b&gt;')
  })
  it('escapes values, shows the address on one line, checkbox Yes, keeps message line breaks, omits empty fields', () => {
    expect(e.html).not.toContain('<b>Smith</b>')
    expect(e.html).toContain('1 Main St, Baton Rouge, LA 70801')
    expect(e.html).toContain('Spring sponsorship<br>for the morning show')
    expect(e.html).not.toContain('Phone')
    expect(e.text).toContain('OK to call: Yes')
    expect(e.text).toContain('Mailing address: 1 Main St, Baton Rouge, LA 70801')
  })
  it('links to the Responses screen when the site address is known', () => {
    expect(e.html).toContain('http://lab.test/admin/forms/responses?form=7&amp;open=123')
    expect(composeEmail({ form, rows, id: 123 })!.html).not.toContain('/admin/forms/responses')
  })
  it('says so when there is no email address, and returns null without recipients', () => {
    const noEmail = composeEmail({ form, rows: rows.filter((r) => r.field !== 'email'), id: 1 })!
    expect(noEmail.html).not.toContain('mailto:')
    expect(noEmail.html).toContain('No email address given')
    expect(composeEmail({ form: { ...form, recipients: [] }, rows, id: 1 })).toBeNull()
  })
  it('responsesHref', () => {
    expect(responsesHref(7)).toBe('/admin/forms/responses?form=7')
    expect(responsesHref(7, 9)).toBe('/admin/forms/responses?form=7&open=9')
  })
})
