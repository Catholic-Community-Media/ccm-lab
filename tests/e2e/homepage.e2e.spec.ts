import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('home: AV-first order with Play and Give in the hero', async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('.home-hero')
  await expect(hero.getByRole('button', { name: /Play live radio|Pause/ })).toBeVisible()
  await expect(hero.getByRole('link', { name: /Give now/ })).toBeVisible()
  const order = await page.locator('main h1, main h2').evaluateAll((hs) => hs.map((h) => h.textContent?.trim() ?? ''))
  const at = (re: RegExp) => order.findIndex((t) => re.test(t))
  // Penpot board order: hero → Today → events | news → prayer → newsletter → recent episodes.
  const seq = [/^Today/, /Event Calendar/, /Latest News/, /Pray For You/, /Newsletter/, /Recent episodes/].map(at)
  for (const i of seq) expect(i).toBeGreaterThan(0)
  expect([...seq].sort((a, b) => a - b)).toEqual(seq)
  await expect(page.getByRole('link', { name: /More news/ })).toHaveAttribute('href', '/news')
})

test('home on a phone: Play and Give above the fold, no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const hero = page.locator('.home-hero')
  for (const b of [hero.getByRole('button', { name: /Play live radio|Pause/ }), hero.getByRole('link', { name: /Give now/ })]) {
    const box = await b.boundingBox()
    expect(box && box.y + box.height).toBeLessThanOrEqual(844)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`home: no serious axe issues (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto('/')
    const r = await new AxeBuilder({ page }).analyze()
    expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([])
  })
}
