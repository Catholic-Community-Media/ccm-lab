import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { addLabCookie } from './helpers'

// Plan 17 (design pass 2) on the lab, desktop.
test.use({ viewport: { width: 1280, height: 900 } })
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

const serious = async (page: Page, skip: string[] = []) =>
  (await new AxeBuilder({ page }).disableRules(skip).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')

test('Today card head is filled with the liturgical color, no chip', async ({ page }) => {
  for (const url of ['/', '/today']) {
    await page.goto(url)
    const head = page.locator('.today-card__head').first()
    await expect(head.locator('.litday__name')).toBeVisible()
    const [bg, surface] = await head.evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el.closest('.today-card')!).backgroundColor])
    expect(bg).not.toBe('rgba(0, 0, 0, 0)')
    expect(bg).not.toBe(surface)
    await expect(page.locator('.today-card .litday__chip')).toHaveCount(0)
  }
})

test('schedule marks the segment on air now', async ({ page }) => {
  await page.goto('/schedule')
  const first = page.locator('.sched__day[data-today] .sched__item[data-start]').first()
  const start = await first.getAttribute('data-start')
  const end = await first.getAttribute('data-end')
  const mid = new Date((Date.parse(start!) + Date.parse(end!)) / 2)
  await page.clock.install({ time: mid })
  await page.reload()
  await expect(page.locator('.sched__item[data-onair]')).toHaveCount(1)
  await expect(page.locator('.sched__item[data-onair]')).toContainText('On air now')
})

test('schedule carousel scrolls by day', async ({ page }) => {
  await page.goto('/schedule')
  const track = page.locator('.sched-carousel__track')
  expect(await track.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
  const before = await track.evaluate((el) => el.scrollLeft)
  await page.getByRole('button', { name: 'Next day' }).click()
  await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before)
  await expect(page.getByRole('button', { name: 'Previous day' })).toBeEnabled()
})

test('WakeUp is a Local Program page', async ({ page }) => {
  await page.goto('/shows/wake-up')
  const hero = page.locator('header.local-hero')
  await expect(hero.getByRole('heading', { level: 1, name: /wake up/i })).toBeVisible()
  if (await hero.locator('.local-hero__player').count()) await expect(hero.locator('.embed__facade')).toBeVisible()
})

test('footer: off-site icon, FCC links separated, 501(c)(3) line', async ({ page }) => {
  await page.goto('/')
  expect(await page.locator('.site-footer a[target=_blank] .ext-icon').count()).toBeGreaterThan(0)
  const fcc = page.locator('.site-footer__fcclist li')
  expect(await fcc.count()).toBeGreaterThanOrEqual(2)
  expect(await fcc.nth(1).evaluate((el) => getComputedStyle(el, '::before').content)).toBe('"·"')
  await expect(page.locator('.site-footer__nonprofit')).toContainText('501(c)(3)')
})

test('Upcoming events has View calendar in its header', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.upev .ui-section').getByRole('link', { name: /View calendar/ })).toBeVisible()
})

for (const scheme of ['light', 'dark'] as const) {
  test(`axe clean on touched pages (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    for (const url of ['/', '/schedule', '/shows/wake-up', '/today']) {
      await page.goto(url)
      expect(await serious(page, url === '/today' ? ['label-content-name-mismatch'] : []), url).toEqual([])
    }
  })
}
