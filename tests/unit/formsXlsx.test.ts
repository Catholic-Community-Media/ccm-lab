import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'
import { sheetToXlsx } from '@/lib/forms/xlsx'
import type { Sheet } from '@/lib/forms/sheet'

const sheet: Sheet = {
  columns: [{ key: 'name', label: 'Name', kind: 'value' }, { key: 'mail', label: 'Address', kind: 'address' }],
  rows: [{ id: 2, createdAt: '2026-11-17T16:04:00Z', name: 'Amy', replyHref: null, emailStatus: 'sent', emailError: null,
    cells: { name: 'Amy', mail: '1 Main, BR, LA 70801' }, raw: { name: 'Amy', 'mail.street': '1 Main', 'mail.city': 'BR', 'mail.state': 'LA', 'mail.zip': '70801' } }],
}

describe('sheetToXlsx', () => {
  it('writes Date (Chicago wall time), #, fields, address split into parts', async () => {
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(await sheetToXlsx(sheet, 'General inquiry'))
    const ws = wb.worksheets[0]
    expect(ws.name).toBe('General inquiry')
    expect((ws.getRow(1).values as unknown[]).slice(1)).toEqual(['Date', '#', 'Name', 'Address — Street', 'Address — Line 2', 'Address — City', 'Address — State', 'Address — ZIP'])
    const r = ws.getRow(2)
    expect((r.getCell(1).value as Date).toISOString()).toBe('2026-11-17T10:04:00.000Z') // 10:04 AM Chicago, stored as wall time
    expect(r.getCell(1).numFmt).toBe('mmm d, yyyy h:mm AM/PM')
    expect((r.values as unknown[]).slice(2).map((v) => v ?? '')).toEqual([2, 'Amy', '1 Main', '', 'BR', 'LA', '70801'])
  })
})
