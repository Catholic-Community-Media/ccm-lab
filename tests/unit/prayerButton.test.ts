import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('the prayer form submits with a kit button reading Send Intention', () => {
  const src = readFileSync('src/blocks/Prayer.tsx', 'utf8')
  expect(src).toContain("'Send Intention'")
  expect(src).toMatch(/className="blk-form__send ui-btn ui-btn--primary"/)
})
