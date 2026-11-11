import { beforeEach, describe, expect, it, vi } from 'vitest'

function fakeWindow(initial: Record<string, string> = {}) {
  const data = { ...initial }
  const localStorage = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v } }
  vi.stubGlobal('window', { localStorage })
  return localStorage
}

describe('player market storage', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.unstubAllGlobals()
  })

  it('reads localStorage once; later external changes do not change the snapshot', async () => {
    const ls = fakeWindow({ 'ccm.market': 'br' })
    const { readStoredMarket } = await import('@/player/storage')
    expect(readStoredMarket()).toBe('br')
    ls.setItem('ccm.market', 'nola')
    expect(readStoredMarket()).toBe('br')
  })

  it('caches "nothing stored" too', async () => {
    const ls = fakeWindow()
    const { readStoredMarket } = await import('@/player/storage')
    expect(readStoredMarket()).toBeNull()
    ls.setItem('ccm.market', 'nola')
    expect(readStoredMarket()).toBeNull()
  })

  it('storeMarket changes the snapshot and notifies subscribers', async () => {
    fakeWindow({ 'ccm.market': 'br' })
    const { readStoredMarket, storeMarket, subscribeMarket } = await import('@/player/storage')
    expect(readStoredMarket()).toBe('br')
    const cb = vi.fn()
    subscribeMarket(cb)
    storeMarket('nola')
    expect(cb).toHaveBeenCalledTimes(1)
    expect(readStoredMarket()).toBe('nola')
  })
})
