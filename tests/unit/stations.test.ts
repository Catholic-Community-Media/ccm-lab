import { describe, expect, it } from 'vitest'
import { isStationKey, normalizeMusic, pickStation, stationsOf, type Market } from '@/lib/markets'

const br: Market = { key: 'br', name: 'Baton Rouge', frequencies: [], streamUrl: 'https://s/br', backupPlayerUrl: 'https://b' }
const nola: Market = { ...br, key: 'nola', name: 'New Orleans', streamUrl: 'https://s/nola' }
const raw = (music: Record<string, unknown> | null) => ({ items: [], music })

describe('stations', () => {
  it('the music stream is a station only when switched on and complete', () => {
    expect(normalizeMusic(raw({ enabled: true, name: 'overflowFM', tagline: 'Sacred', streamUrl: 'https://s/overflow', artwork: { url: '/a.png', sizes: { thumb: { url: '/a-256.png' } } } }), 'https://b'))
      .toEqual({ key: 'overflow', kind: 'music', name: 'overflowFM', tagline: 'Sacred', streamUrl: 'https://s/overflow', backupPlayerUrl: 'https://b', artwork: '/a-256.png' })
    expect(normalizeMusic(raw({ enabled: false, name: 'overflowFM', streamUrl: 'https://s/overflow' }), '')).toBeNull()
    expect(normalizeMusic(raw({ enabled: true, name: '', streamUrl: 'https://s/overflow' }), '')).toBeNull()
    expect(normalizeMusic(raw(null), '')).toBeNull()
  })
  it('markets first, then the music stream; a stored overflow choice is kept, anything else falls back to Baton Rouge', () => {
    const music = normalizeMusic(raw({ enabled: true, name: 'overflowFM', streamUrl: 'https://s/overflow' }), 'https://b')
    const all = stationsOf([br, nola], music)
    expect(all.map((s) => [s.key, s.kind])).toEqual([['br', 'radio'], ['nola', 'radio'], ['overflow', 'music']])
    expect(pickStation(all, 'overflow')?.key).toBe('overflow')
    expect(pickStation(stationsOf([br, nola], null), 'overflow')?.key).toBe('br')
    expect(pickStation(all, 'nope')?.key).toBe('br')
    expect([isStationKey('overflow'), isStationKey('nola'), isStationKey('x')]).toEqual([true, true, false])
  })
})
