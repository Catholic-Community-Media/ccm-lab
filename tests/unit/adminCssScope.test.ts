import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isScoped, splitSelectors, topLevelSelectors } from '@/lib/cssScope'

/** Every admin stylesheet and the wrapper all its rules must sit under. A new admin CSS file must be added here. */
const WRAPPERS: Record<string, string> = {
  'src/components/admin/site/board.css': 'sbx',
  'src/components/admin/pageEditor/pageEditor.css': 'pe',
  'src/components/admin/screens/screens.css': 'cs',
  'src/components/admin/forms/responses.css': 'forms-admin',
  'src/components/admin/prayer/prayer.css': 'prayer',
  'src/components/admin/pledge/pledge.css': 'pledge',
  'src/components/admin/events/events-admin.css': 'events-admin',
  'src/components/admin/news/wire.css': 'wire',
  'src/components/admin/news/story-body.css': 'news-body',
  'src/components/admin/news/photo-suite.css': 'photo-suite',
  'src/components/admin/account/avatar.css': 'staff-avatar',
  'src/components/admin/nav/nav.css': 'ccm-nav',
  'src/components/admin/brand/brand.css': 'ccm-brand',
  'src/components/admin/schedule/scheduleEditor.css': 'sched-edit',
  'src/components/admin/schedule/scheduleAdmin.css': 'sched-admin',
  'src/components/admin/announcement/icon-picker.css': 'icon-pick',
}
/** Files allowed an intentional :root token block (none today). */
const ROOT_OK = new Set<string>()

describe('admin CSS is scoped (Payload bundles all admin CSS into one sheet)', () => {
  it('every admin stylesheet has a registered wrapper', () => {
    const files = (readdirSync('src/components/admin', { recursive: true }) as string[]).filter((f) => f.endsWith('.css')).map((f) => `src/components/admin/${f}`)
    expect(files.sort()).toEqual(Object.keys(WRAPPERS).sort())
  })
  it('every top-level selector sits under its wrapper', () => {
    for (const [file, prefix] of Object.entries(WRAPPERS)) {
      const sels = topLevelSelectors(readFileSync(file, 'utf8'))
      expect(sels.length, file).toBeGreaterThan(0)
      for (const s of sels) expect(isScoped(s, prefix, { allowRoot: ROOT_OK.has(file) }), `${file}: ${s}`).toBe(true)
    }
  })
})

describe('cssScope helpers', () => {
  it('finds selectors at the top level and inside @media, skipping @font-face/@keyframes bodies and comments', () => {
    const css = '/* .x { } */ .a .b, .a:hover { color: red } @media (max-width: 1px) { .a .c { x: y } } @keyframes k { from { a: b } } @font-face { font-family: z } :root { --x: 1 }'
    expect(topLevelSelectors(css)).toEqual(['.a .b', '.a:hover', '.a .c', ':root'])
  })
  it('splits selector lists only at top-level commas', () => {
    expect(splitSelectors('.a:is(.b, .c), .d')).toEqual(['.a:is(.b, .c)', '.d'])
  })
  it('accepts the wrapper, prefixed classes, theme qualifiers and body:has(wrapper); rejects bare selectors', () => {
    expect(isScoped('.sbx .card', 'sbx')).toBe(true)
    expect(isScoped('.cs.cs--home', 'cs')).toBe(true)
    expect(isScoped('.pe-btn', 'pe')).toBe(true)
    expect(isScoped("html[data-theme='dark'] .cs", 'cs')).toBe(true)
    expect(isScoped('body:has(.pe) [data-radix-popper-content-wrapper]', 'pe')).toBe(true)
    expect(isScoped('.card', 'sbx')).toBe(false)
    expect(isScoped('.csx .a', 'cs')).toBe(false)
    expect(isScoped('a', 'cs')).toBe(false)
    expect(isScoped(':root', 'cs')).toBe(false)
    expect(isScoped(':root', 'cs', { allowRoot: true })).toBe(true)
  })
})
