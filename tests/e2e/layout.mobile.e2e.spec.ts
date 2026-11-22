import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

// Plan 14 sweep: every public route fits a phone (no sideways scroll) and passes axe in dark mode.
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

const ROUTES = ['/', '/listen', '/watch', '/shows', '/shows/wake-up', '/schedule', '/events', '/calendar', '/events/submit', '/news', '/reflections', '/today', '/staff', '/terms', '/design-kit']

for (const width of [375, 390]) {
  test(`no sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    const wide: string[] = []
    for (const r of ROUTES) {
      await page.goto(r)
      if (!(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))) wide.push(r)
    }
    expect(wide).toEqual([])
  })
}

test('dark mode: no serious axe issues on any public route', async ({ page }) => {
  test.setTimeout(180_000)
  await page.emulateMedia({ colorScheme: 'dark' })
  const bad: Record<string, string[]> = {}
  for (const r of ROUTES) {
    await page.goto(r)
    const v = (await new AxeBuilder({ page }).disableRules(['label-content-name-mismatch']).analyze()).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical')
    if (v.length) bad[r] = v.map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
  }
  expect(bad).toEqual({})
})
