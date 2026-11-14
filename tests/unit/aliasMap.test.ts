import { describe, expect, it } from 'vitest'
import { buildAliasMap, resolvePath } from '@/lib/site/aliasMap'

describe('alias map', () => {
  const map = buildAliasMap([
    { aliases: ['italy', 'pages/123/italy'], target: '/2023-italy-pilgrimage' },
    { aliases: ['wake'], target: '/shows/wake-up' },
  ])
  it('resolves aliases, case and slashes ignored', () => {
    expect(resolvePath(map, '/Italy/')).toBe('/2023-italy-pilgrimage')
    expect(resolvePath(map, 'pages/123/italy')).toBe('/2023-italy-pilgrimage')
    expect(resolvePath(map, '/wake')).toBe('/shows/wake-up')
    expect(resolvePath(map, '/nope')).toBeUndefined()
  })
})
