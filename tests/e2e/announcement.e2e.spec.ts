import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { addLabCookie } from './helpers'

// Plan 18, lab only, after `.superpowers/sdd/p18-state.sh <state>` (+ ~30 s for the cache): ANNOUNCE_STATE=info|urgent|past|off.
const STATE = process.env.ANNOUNCE_STATE ?? 'off'
test.use({ viewport: { width: 1280, height: 900 } })
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

const strip = (page: Page) => page.locator('section[aria-label="Announcement"]')
const seriousIn = async (page: Page) =>
  (await new AxeBuilder({ page }).include('section[aria-label="Announcement"]').analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
const loaded = (page: Page) => page.waitForResponse((r) => r.url().endsWith('/api/announcement'))

test.describe('announcement · info', () => {
  test.skip(STATE !== 'info', 'seed the info state first')

  test('sits in the header with its icon and stays at the top while scrolling', async ({ page }) => {
    await page.goto('/')
    const s = page.locator('header.site-header').locator('section[aria-label="Announcement"]')
    await expect(s).toContainText('Christmas Mass schedule is posted.')
    await expect(s.locator('svg.announce__icon')).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, 2000))
    await page.waitForTimeout(400)
    expect((await s.boundingBox())!.y).toBeLessThan(200)
  })

  test('✕ hides it for this reader until the notice changes (localStorage)', async ({ page }) => {
    await page.goto('/')
    await expect(strip(page)).toBeVisible()
    await page.getByRole('button', { name: 'Dismiss announcement' }).click()
    await expect(strip(page)).toHaveCount(0)
    await Promise.all([loaded(page), page.reload()])
    await expect(strip(page)).toHaveCount(0)
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await expect(strip(page)).toBeVisible()
  })

  for (const scheme of ['light', 'dark'] as const) {
    test(`axe clean (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto('/')
      await expect(strip(page)).toBeVisible()
      expect(await seriousIn(page)).toEqual([])
    })
  }
})

test.describe('announcement · urgent', () => {
  test.skip(STATE !== 'urgent', 'seed the urgent state first')
  for (const scheme of ['light', 'dark'] as const) {
    test(`red strip, axe clean (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto('/')
      await expect(strip(page)).toHaveClass(/announce--urgent/)
      expect(await seriousIn(page)).toEqual([])
    })
  }
})

test.describe('announcement · past / off', () => {
  test.skip(STATE !== 'past' && STATE !== 'off', 'seed the past or off state first')
  test('nothing shows', async ({ page }) => {
    await Promise.all([loaded(page), page.goto('/')])
    await page.waitForTimeout(300)
    await expect(strip(page)).toHaveCount(0)
  })
})

// More styles: ANNOUNCE_STATE=gold|violet|liturgical.
const STYLE: Record<string, { cls: RegExp; text: string }> = {
  gold: { cls: /announce--gold/, text: 'The fall drive reached its goal.' },
  violet: { cls: /announce--season/, text: 'Advent Lessons and Carols' },
  liturgical: { cls: /announce--season/, text: 'Pray with us' },
}
test.describe('announcement · styles', () => {
  test.skip(!(STATE in STYLE), 'seed gold, violet or liturgical first')
  for (const scheme of ['light', 'dark'] as const) {
    test(`${STATE} fill, axe clean (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.goto('/')
      await expect(strip(page)).toContainText(STYLE[STATE].text)
      await expect(strip(page)).toHaveClass(STYLE[STATE].cls)
      expect(await seriousIn(page)).toEqual([])
      await strip(page).screenshot({ path: `.superpowers/sdd/p18-style-${STATE}-${scheme}.png` })
    })
  }
})
