import ExcelJS from 'exceljs'
import type { Sheet } from './sheet'

const PARTS = [['street', 'Street'], ['line2', 'Line 2'], ['city', 'City'], ['state', 'State'], ['zip', 'ZIP']] as const
const WALL = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })

/** Excel has no time zones: store Chicago wall time as if it were UTC so the cell reads the local time. */
export function chicagoWall(iso: string): Date {
  const p = Object.fromEntries(WALL.formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
  return new Date(Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second))
}

export async function sheetToXlsx(sheet: Sheet, title: string): Promise<Buffer> {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet(title.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Responses', { views: [{ state: 'frozen', ySplit: 1 }] })
  const cols = sheet.columns.flatMap((c) => (c.kind === 'address' ? PARTS.map(([p, l]) => ({ header: `${c.label} — ${l}`, get: (r: Sheet['rows'][number]) => r.raw[`${c.key}.${p}`] ?? '' })) : [{ header: c.label, get: (r: Sheet['rows'][number]) => r.cells[c.key] ?? '' }]))
  ws.addRow(['Date', '#', ...cols.map((c) => c.header)]).font = { bold: true }
  for (const r of sheet.rows) ws.addRow([chicagoWall(r.createdAt), r.id, ...cols.map((c) => c.get(r))])
  ws.getColumn(1).numFmt = 'mmm d, yyyy h:mm AM/PM'
  ws.getColumn(1).width = 22
  for (let i = 3; i <= cols.length + 2; i++) ws.getColumn(i).width = 24
  return Buffer.from(await wb.xlsx.writeBuffer())
}
