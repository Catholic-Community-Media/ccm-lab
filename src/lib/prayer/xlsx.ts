import ExcelJS from 'exceljs'
import { chicagoWall } from '@/lib/forms/xlsx'
import { displayName, emailName } from './displayName'
import type { Intention } from './types'

/** Staff download: full names. `forEmail`: the emailed copy — Received · Name (First L.) · Intention only. */
export async function intentionsToXlsx(rows: Intention[], { forEmail = false }: { forEmail?: boolean } = {}): Promise<Buffer> {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Prayer intentions', { views: [{ state: 'frozen', ySplit: 1 }] })
  if (forEmail) {
    ws.addRow(['Received', 'Name', 'Intention']).font = { bold: true }
    for (const i of rows) ws.addRow([chicagoWall(i.createdAt), emailName(i), i.intention])
    ws.getColumn(1).numFmt = 'mmm d, yyyy h:mm AM/PM'
    ws.getColumn(1).width = 22
    ws.getColumn(2).width = 18
    ws.getColumn(3).width = 80
    ws.getColumn(3).alignment = { wrapText: true, vertical: 'top' }
    return Buffer.from(await wb.xlsx.writeBuffer())
  }
  ws.addRow(['Received', 'Display name', 'First name', 'Last name', 'Intention', 'Status']).font = { bold: true }
  for (const i of rows) ws.addRow([chicagoWall(i.createdAt), displayName(i), i.firstName ?? '', i.lastName ?? '', i.intention, i.status])
  ws.getColumn(1).numFmt = 'mmm d, yyyy h:mm AM/PM'
  ws.getColumn(1).width = 22
  for (const c of [2, 3, 4, 6]) ws.getColumn(c).width = 18
  ws.getColumn(5).width = 80
  ws.getColumn(5).alignment = { wrapText: true, vertical: 'top' }
  return Buffer.from(await wb.xlsx.writeBuffer())
}
