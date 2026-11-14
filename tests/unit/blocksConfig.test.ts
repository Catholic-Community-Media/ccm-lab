import { describe, expect, it } from 'vitest'
import { buildBlocksConfig } from '@/blocks/config'

describe('buildBlocksConfig', () => {
  it('registers the core modules in the Core tab with a width option each', () => {
    const c = buildBlocksConfig({ role: 'editor' })
    for (const name of ['Text', 'Image', 'Buttons', 'Links', 'Documents']) {
      expect(c.components[name], name).toBeDefined()
      expect(c.components[name].fields?.width).toMatchObject({ type: 'radio' })
    }
    expect(c.categories?.core?.components).toEqual(['Text', 'Image', 'Buttons', 'Links', 'Documents'])
  })
})
