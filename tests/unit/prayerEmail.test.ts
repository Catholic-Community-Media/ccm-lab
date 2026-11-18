import { describe, expect, it } from 'vitest'
import { composeDigest, composeIntentionEmail, digestTitle } from '@/lib/prayer/email'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'

const base = { id: 123, firstName: 'Sarah', lastName: 'Robichaux', display: 'firstLast' as const, intention: 'For my <mother>\nand dad', status: 'new' as const, createdAt: '2026-11-18T14:05:00.000Z' }

describe('composeIntentionEmail', () => {
  it('subject has id and display name only; body has full name, choice, text (escaped)', () => {
    const m = composeIntentionEmail({ intention: base, approveUrl: null })
    expect(m.subject).toBe('Prayer intention #123 — Sarah R.')
    expect(m.text).toContain('Sarah Robichaux')
    expect(m.text).toContain('Shown as: Sarah R. (Display first name and last initial)')
    expect(m.text).toContain('For my <mother>\nand dad')
    expect(m.html).toContain('For my &lt;mother&gt;<br>and dad')
    expect(m.html).not.toContain('Approve')
  })
  it('staff copy has the Approve button', () => {
    const m = composeIntentionEmail({ intention: base, approveUrl: 'http://lab/admin/prayer?id=123' })
    expect(m.html).toContain('href="http://lab/admin/prayer?id=123"')
    expect(m.html).toContain('Approve name for the list')
    expect(m.text).toContain('Approve name for the list: http://lab/admin/prayer?id=123')
  })
  it('anonymous with no names still has a sensible header line', () => {
    const m = composeIntentionEmail({ intention: { ...base, firstName: '', lastName: '', display: 'anonymous' }, approveUrl: null })
    expect(m.subject).toBe('Prayer intention #123 — Anonymous')
    expect(m.text).toContain('(no name given)')
  })
  it('header values never contain line breaks', () => {
    const m = composeIntentionEmail({ intention: { ...base, firstName: 'A\r\nBcc: x@y.z' }, approveUrl: null })
    expect(m.subject).not.toMatch(/[\r\n]/)
  })
})

describe('composeDigest', () => {
  it('lists oldest first with count in the subject', () => {
    const rows = [{ ...base, id: 2, createdAt: '2026-11-18T09:00:00Z' }, { ...base, id: 1, createdAt: '2026-11-17T20:00:00Z', firstName: 'Joe', display: 'first' as const }]
    const m = composeDigest({ rows, title: 'Tue Nov 18' })
    expect(m.subject).toBe('Prayer intentions — Tue Nov 18 (2)')
    expect(m.text.indexOf('Joe')).toBeLessThan(m.text.indexOf('Sarah'))
    expect(m.html).toContain('&lt;mother&gt;')
  })
  it('digestTitle is the Chicago date', () => {
    expect(digestTitle(chicagoWallToUtc('2026-11-18', 300))).toBe('Wed Nov 18')
  })
})
