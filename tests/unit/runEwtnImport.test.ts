import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { EWTN_URL, MIN_ENTRIES } from '@/lib/schedule/importPlan'
import { EWTN_SHOWS_URL } from '@/lib/shows/ewtnShowPage'
import { runEwtnImport } from '@/lib/schedule/runEwtnImport'

vi.mock('@/lib/revalidate', () => ({ safeRevalidateTag: vi.fn() }))

// Repeat the first fixture entry MIN_ENTRIES+ times on distinct half-hour slots.
const html = readFileSync('tests/fixtures/ewtn-schedule.html', 'utf8')
const block = html.match(/<div class="schedule__entry">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*(?=<div class="schedule__entry">)/)![0]
const big = '<html><body><div class="schedule">' + Array.from({ length: MIN_ENTRIES + 5 }, (_, i) => {
  const s = new Date(Date.parse('2026-11-10T00:00:00Z') + i * 1_800_000).toISOString().replace('.000', '')
  const e = new Date(Date.parse('2026-11-10T00:00:00Z') + (i + 1) * 1_800_000).toISOString().replace('.000', '')
  return block.replace(/data-datetime="[^"]*"/, `data-datetime="${s}"`).replace(/data-endtime="[^"]*"/, `data-endtime="${e}"`)
}).join('') + '</div></body></html>'

const now = Date.parse('2026-11-09T15:00:00Z')
function fake(global: Record<string, unknown>, failUpdate = false, failFind = false) {
  const updateGlobal = vi.fn(async (a: { data: Record<string, unknown> }) => {
    if (failUpdate && 'lastError' in a.data && a.data.lastError) throw new Error('db down')
    return {}
  })
  const find = vi.fn(async () => { if (failFind) throw new Error('shows down'); return { docs: [] } })
  const payload = { findGlobal: vi.fn(async () => global), updateGlobal, find, create: vi.fn(), update: vi.fn(), logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() } }
  return { payload: payload as never, updateGlobal }
}
const okFetch = () => vi.fn(async () => new Response(big, { status: 200 })) as unknown as typeof fetch
const fresh = { importedAt: '2026-11-09T09:00:00.000Z', entries: [], consecutiveFailures: 0 } // imported after 2 AM CT: not due

describe('runEwtnImport', () => {
  it('a failing shows lookup does not fail the import', async () => {
    const { payload, updateGlobal } = fake(fresh, false, true)
    expect(await runEwtnImport(payload, { force: true, fetchImpl: okFetch(), now })).toEqual({ status: 'imported', count: MIN_ENTRIES + 5 })
    expect(updateGlobal).toHaveBeenCalledTimes(1)
  })
  it('skips without fetching when not due and not forced', async () => {
    const { payload, updateGlobal } = fake(fresh)
    const fetchImpl = okFetch()
    expect(await runEwtnImport(payload, { fetchImpl, now })).toEqual({ status: 'skipped' })
    expect(fetchImpl).not.toHaveBeenCalled()
    expect(updateGlobal).not.toHaveBeenCalled()
  })
  it('force fetches even when not due; success writes entries and resets the counter', async () => {
    const { payload, updateGlobal } = fake({ ...fresh, consecutiveFailures: 3, lastError: 'old' })
    const fetchImpl = okFetch()
    const r = await runEwtnImport(payload, { force: true, fetchImpl, now })
    expect(fetchImpl).toHaveBeenCalledTimes(2) // schedule, then the show directory (stubs for unmatched titles)
    expect((fetchImpl as any).mock.calls[0][0]).toBe(EWTN_URL)
    expect((fetchImpl as any).mock.calls[1][0]).toBe(EWTN_SHOWS_URL)
    expect(r).toEqual({ status: 'imported', count: MIN_ENTRIES + 5 })
    const data = updateGlobal.mock.calls[0][0].data as Record<string, unknown>
    expect(data).toMatchObject({ entryCount: MIN_ENTRIES + 5, lastError: null, consecutiveFailures: 0, importedAt: new Date(now).toISOString() })
    expect((data.entries as unknown[]).length).toBe(MIN_ENTRIES + 5)
  })
  it('HTTP 500: records the failure and rethrows', async () => {
    const { payload, updateGlobal } = fake({ importedAt: null, consecutiveFailures: 1 })
    const fetchImpl = vi.fn(async () => new Response('x', { status: 500 })) as unknown as typeof fetch
    await expect(runEwtnImport(payload, { fetchImpl, now })).rejects.toThrow('EWTN schedule HTTP 500')
    expect(updateGlobal.mock.calls[0][0].data).toMatchObject({ lastError: 'EWTN schedule HTTP 500', consecutiveFailures: 2 })
  })
  it('rethrows the ORIGINAL error even when recording the failure fails', async () => {
    const { payload } = fake({ importedAt: null, consecutiveFailures: 0 }, true)
    const fetchImpl = vi.fn(async () => new Response('x', { status: 500 })) as unknown as typeof fetch
    await expect(runEwtnImport(payload, { fetchImpl, now })).rejects.toThrow('EWTN schedule HTTP 500')
  })
  it('records a non-Error throw', async () => {
    const { payload, updateGlobal } = fake({ importedAt: null })
    const fetchImpl = vi.fn(async () => { throw 'boom' }) as unknown as typeof fetch
    await expect(runEwtnImport(payload, { fetchImpl, now })).rejects.toBe('boom')
    expect(updateGlobal.mock.calls[0][0].data).toMatchObject({ lastError: 'boom' })
  })
  it('too few parsed entries counts as a failure', async () => {
    const { payload } = fake({ importedAt: null })
    const fetchImpl = vi.fn(async () => new Response(html, { status: 200 })) as unknown as typeof fetch
    await expect(runEwtnImport(payload, { fetchImpl, now })).rejects.toThrow(/only 4 entries/)
  })
})
