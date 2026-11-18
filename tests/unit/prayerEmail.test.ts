import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'
import { composeDigest, composeIntentionEmail, digestTitle } from '@/lib/prayer/email'
import { intentionsToXlsx } from '@/lib/prayer/xlsx'
import { chicagoWallToUtc } from '@/lib/schedule/chicago'

const base = { id: 123, firstName: 'Sarah', lastName: 'Robichaux', display: 'firstLast' as const, intention: 'For my <mother>\nand dad', status: 'new' as const, createdAt: '2026-11-18T14:05:00.000Z' }

describe('composeIntentionEmail', () => {
  it('subject and body use First L. only; text escaped', () => {
    const m = composeIntentionEmail({ intention: base, approveUrl: null })
    expect(m.subject).toBe('Prayer intention #123 — Sarah R.')
    expect(m.text.startsWith('Sarah R.\n')).toBe(true)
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
  it('no first name → Anonymous', () => {
    const m = composeIntentionEmail({ intention: { ...base, firstName: '', lastName: '', display: 'anonymous' }, approveUrl: null })
    expect(m.subject).toBe('Prayer intention #123 — Anonymous')
    expect(m.text.startsWith('Anonymous\n')).toBe(true)
  })
  it('never contains the last name, whatever the website choice (incl. Anonymous + name, and staff copies)', () => {
    for (const display of ['initials', 'first', 'firstLast', 'anonymous'] as const) {
      for (const approveUrl of [null, 'http://lab/admin/prayer?id=123']) {
        const m = composeIntentionEmail({ intention: { ...base, display }, approveUrl })
        for (const part of [m.subject, m.html, m.text]) expect(part).not.toContain('Robichaux')
        expect(m.subject).toBe('Prayer intention #123 — Sarah R.')
      }
    }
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
    expect(m.text).toContain('Joe R. · ')
    for (const part of [m.subject, m.html, m.text]) expect(part).not.toContain('Robichaux')
  })
  it('digestTitle is the Chicago date', () => {
    expect(digestTitle(chicagoWallToUtc('2026-11-18', 300))).toBe('Wed Nov 18')
  })
})

describe('intentionsToXlsx', () => {
  const cells = async (buf: Buffer) => {
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(buf as unknown as ArrayBuffer)
    const out: string[][] = []
    wb.worksheets[0].eachRow((r) => out.push((r.values as unknown[]).slice(1).map((v) => (v instanceof Date ? v.toISOString() : String(v ?? '')))))
    return out
  }
  const rows = [base, { ...base, id: 124, display: 'anonymous' as const }, { ...base, id: 125, firstName: '', lastName: '', display: 'anonymous' as const }]
  it('emailed copy: Received · Name · Intention, First L. only, no last name in any cell', async () => {
    const c = await cells(await intentionsToXlsx(rows, { forEmail: true }))
    expect(c[0]).toEqual(['Received', 'Name', 'Intention'])
    expect(c.slice(1).map((r) => r[1])).toEqual(['Sarah R.', 'Sarah R.', 'Anonymous'])
    for (const r of c) for (const v of r) expect(v).not.toContain('Robichaux')
  })
  it('staff download keeps full names', async () => {
    const c = await cells(await intentionsToXlsx(rows))
    expect(c[0]).toEqual(['Received', 'Display name', 'First name', 'Last name', 'Intention', 'Status'])
    expect(c[1][3]).toBe('Robichaux')
  })
})
