import type { Endpoint } from 'payload'
import { hasRole } from '@/access/roles'
import { filterSort } from '@/lib/forms/sheet'
import { sheetToXlsx } from '@/lib/forms/xlsx'

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'form'

export const formResponsesXlsxEndpoint: Endpoint = {
  path: '/form-responses/xlsx',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'Sign in' }, { status: 401 })
    if (!hasRole(req.user as { role?: string }, 'admin', 'editor')) return Response.json({ error: 'Forbidden' }, { status: 403 })
    const u = new URL(req.url ?? '', 'http://localhost')
    const id = Number(u.searchParams.get('form'))
    // Loaded lazily: queries.ts is server-only and imports the config, which would break `payload generate:importmap`.
    const { getResponsesData } = await import('@/lib/forms/queries')
    const data = await getResponsesData(Number.isInteger(id) ? id : null)
    if (!data.sheet || data.formId !== id) return Response.json({ error: 'Not found' }, { status: 404 })
    const sheet = filterSort(data.sheet, u.searchParams.get('q') ?? '', { key: u.searchParams.get('sort') || 'date', dir: u.searchParams.get('dir') === 'asc' ? 'asc' : 'desc' })
    const title = data.forms.find((f) => f.id === id)!.title
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date())
    return new Response(new Uint8Array(await sheetToXlsx(sheet, title)), { headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${slug(title)}-responses-${day}.xlsx"`,
      'Cache-Control': 'private, no-store',
    } })
  },
}
