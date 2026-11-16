import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { OUT, render } from '../../scripts/gen-preview-css.mjs'

describe('editor preview CSS bundle', () => {
  it('is up to date (run npm run gen:preview-css)', () => {
    expect(readFileSync(OUT, 'utf8')).toBe(render())
  })
  it('includes the video facade styles (Latest videos play icons in the preview)', () => {
    expect(render()).toContain('.embed__play')
  })
})
