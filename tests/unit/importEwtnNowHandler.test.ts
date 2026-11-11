import { describe, expect, it, vi } from 'vitest'
import { createImportEwtnNowHandler } from '@/endpoints/importEwtnNow'

const NOW = Date.parse('2026-11-09T15:00:00Z')
function setup(user: { role: string } | null, lastAttemptAt: string | null = null, run?: (...a: never[]) => Promise<unknown>) {
  const calls: string[] = []
  const findGlobal = vi.fn(async () => ({ lastAttemptAt }))
  const updateGlobal = vi.fn(async () => { calls.push('claim'); return {} })
  const runEwtnImport = vi.fn(async () => { calls.push('run'); return run ? await run() : { status: 'imported', count: 252 } })
  const handler = createImportEwtnNowHandler({ runEwtnImport: runEwtnImport as never, now: () => NOW })
  const req = { user, payload: { findGlobal, updateGlobal } } as never
  return { handler, req, findGlobal, updateGlobal, runEwtnImport, calls }
}

describe('import-ewtn handler', () => {
  it('401 without a user: no DB read, no import', async () => {
    const t = setup(null)
    const r = await t.handler(t.req)
    expect(r.status).toBe(401)
    expect(t.findGlobal).not.toHaveBeenCalled()
    expect(t.runEwtnImport).not.toHaveBeenCalled()
  })
  it.each(['volunteer', 'events'])('403 for %s: no DB read, no import', async (role) => {
    const t = setup({ role })
    expect((await t.handler(t.req)).status).toBe(403)
    expect(t.findGlobal).not.toHaveBeenCalled()
    expect(t.runEwtnImport).not.toHaveBeenCalled()
  })
  it('429 within the cooldown: no claim, no import', async () => {
    const t = setup({ role: 'admin' }, new Date(NOW - 5000).toISOString())
    const r = await t.handler(t.req)
    expect(r.status).toBe(429)
    expect(await r.json()).toEqual({ error: 'Please wait a minute before importing again.' })
    expect(t.updateGlobal).not.toHaveBeenCalled()
    expect(t.runEwtnImport).not.toHaveBeenCalled()
  })
  it('go: claims the slot before running, 200 with count', async () => {
    const t = setup({ role: 'editor' })
    const r = await t.handler(t.req)
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ ok: true, count: 252 })
    expect(t.calls).toEqual(['claim', 'run'])
    expect(t.updateGlobal).toHaveBeenCalledWith({ slug: 'ewtnSchedule', data: { lastAttemptAt: new Date(NOW).toISOString() } })
    expect(t.runEwtnImport).toHaveBeenCalledWith(expect.anything(), { force: true })
  })
  it('502 with the (truncated) message when the import fails', async () => {
    const t = setup({ role: 'admin' }, null, async () => { throw new Error('x'.repeat(400)) })
    const r = await t.handler(t.req)
    expect(r.status).toBe(502)
    const body = (await r.json()) as { ok: boolean; error: string }
    expect(body.ok).toBe(false)
    expect(body.error).toHaveLength(300)
  })
  it('429 while an import is in flight, and the flag clears afterwards', async () => {
    let release!: () => void
    const t = setup({ role: 'admin' }, null, () => new Promise((res) => { release = () => res({ status: 'imported', count: 1 }) }))
    const first = t.handler(t.req)
    await vi.waitFor(() => expect(t.runEwtnImport).toHaveBeenCalledTimes(1))
    const second = await t.handler(t.req)
    expect(second.status).toBe(429)
    expect(await second.json()).toEqual({ error: 'An import is already running.' })
    expect(t.runEwtnImport).toHaveBeenCalledTimes(1)
    release()
    expect((await first).status).toBe(200)
    t.runEwtnImport.mockResolvedValueOnce({ status: 'imported', count: 2 } as never)
    expect((await t.handler(t.req)).status).toBe(200) // flag cleared (mock findGlobal still reports no recent attempt)
  })
})
