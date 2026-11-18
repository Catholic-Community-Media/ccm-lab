import ExcelJS from 'exceljs'
import { chicagoWall } from '@/lib/forms/xlsx'
import { displayName } from './displayName'
import type { Intention } from './types'

export async function intentionsToXlsx(rows: Intention[]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Prayer intentions', { views: [{ state: 'frozen', ySplit: 1 }] })
  ws.addRow(['Received', 'Display name', 'First name', 'Last name', 'Intention', 'Status']).font = { bold: true }
  for (const i of rows) ws.addRow([chicagoWall(i.createdAt), displayName(i), i.firstName ?? '', i.lastName ?? '', i.intention, i.status])
  ws.getColumn(1).numFmt = 'mmm d, yyyy h:mm AM/PM'
  ws.getColumn(1).width = 22
  for (const c of [2, 3, 4, 6]) ws.getColumn(c).width = 18
  ws.getColumn(5).width = 80
  ws.getColumn(5).alignment = { wrapText: true, vertical: 'top' }
  return Buffer.from(await wb.xlsx.writeBuffer())
}
