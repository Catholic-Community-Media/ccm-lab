import { globSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { findViolations } from '@/styles/styleGuard'
import { ALLOW } from '@/styles/styleGuardAllow'

describe('findViolations', () => {
  it('flags raw colours, font sizes and radii', () => {
    const v = findViolations('a{color:#fff;font-size:14px;border-radius:4px}\nb{color:var(--color-text);font-size:var(--step-0);border-radius:var(--radius-sm)}')
    expect(v.map((x) => x.rule)).toEqual(['color', 'font-size', 'radius'])
    expect(findViolations('a{\n background: rgb(0 0 0 / .5) }')[0]).toMatchObject({ line: 2, rule: 'color' })
  })
  it('allows keywords, custom properties and the pill/circle radii', () => {
    expect(findViolations('a{color:currentColor;background:transparent;border-radius:999px;--x:#fff}b{border-radius:50%;font-size:inherit;border-radius:0}')).toEqual([])
    expect(findViolations('/* #fff 12px */ a{color:inherit}')).toEqual([])
  })
})

// Public CSS: admin screens, print sheets and the token file itself are out of scope.
const files = globSync('src/**/*.css').filter((f) => !f.includes('/admin/') && !f.endsWith('tokens.css') && !f.endsWith('print.css')).sort()

describe('public CSS uses tokens', () => {
  for (const f of files) {
    it(f, () => {
      const allowed = ALLOW.filter((a) => a.file === f).map((a) => a.match)
      const bad = findViolations(readFileSync(f, 'utf8')).filter((v) => !allowed.some((m) => v.text.includes(m)))
      expect(bad, JSON.stringify(bad, null, 1)).toEqual([])
    })
  }
  it('every ALLOW entry still points at an existing public CSS file', () => {
    for (const a of ALLOW) expect(files).toContain(a.file)
  })
})

// A var() that is never defined fails silently (the property just drops out). Plan 14 hit this with the guide's paper tokens.
const RUNTIME_VARS = ['--font-heading-src', '--font-body-src', '--ui-grid-min', '--chip-color', '--season-accent', '--on-season-accent', '--w'] // set by next/font or inline styles

describe('every CSS variable used on the public site is defined', () => {
  it('finds a definition for each var(--name)', () => {
    const defined = new Set<string>(RUNTIME_VARS)
    for (const f of globSync('src/**/*.css')) for (const m of readFileSync(f, 'utf8').matchAll(/(--[\w-]+)\s*:/g)) defined.add(m[1])
    const missing = new Set<string>()
    for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/var\((--[\w-]+)/g)) if (!defined.has(m[1])) missing.add(`${m[1]} (${f})`)
    expect([...missing]).toEqual([])
  })
})
