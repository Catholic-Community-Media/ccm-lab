import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

// Lab only, after `.superpowers/sdd/p15-state.sh <state>`: PLEDGE_STATE=live|offAir|ended picks the block that matches the seeded Lab test drive.
const STATE = process.env.PLEDGE_STATE ?? 'live'
const serious = (r: { violations: { impact?: string | null }[] }) => r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
test.use({ viewport: { width: 1280, height: 900 } })
test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test.describe('pledge drive · live', () => {
  test.skip(STATE !== 'live', 'seed the live state first')

  test('/api/pledge is live and never carries Anonymous names or notes', async ({ request }) => {
    const r = await request.get('/api/pledge')
    expect(r.ok()).toBe(true)
    const body = await r.text()
    const p = JSON.parse(body)
    expect(p.state).toBe('live')
    expect(p.shoutouts.map((s: { name: string }) => s.name)).toContain('Anonymous')
    expect(body).not.toContain('SecretName')
    expect(body).not.toContain('"note"')
  })

  test('home: live hero, banner, Drive box, match, clubs with JOIN, ticker', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('pledge-hero-live')).toBeVisible()
    await expect(page.getByTestId('pledge-banner')).toBeVisible()
    await expect(page.getByTestId('drive-box')).toBeVisible()
    await expect(page.getByTestId('pledge-match')).toContainText('will match every gift up to')
    await expect(page.getByRole('heading', { name: 'New club members this drive' })).toBeVisible()
    await page.getByRole('button', { name: 'Join Coffee Club' }).click()
    await expect(page.getByRole('dialog', { name: 'Join Coffee Club' }).locator('iframe')).toHaveAttribute('src', /zeffy\.com/)
    await page.keyboard.press('Escape')
    const ticker = page.getByTestId('shoutout-ticker')
    await expect(ticker).toContainText('Anonymous')
    await expect(ticker).not.toContainText('SecretName')
    expect(serious(await new AxeBuilder({ page }).exclude('iframe').analyze())).toEqual([])
  })

  test('volunteer page: passcode, wrong passcode, send a shout-out', async ({ page }) => {
    await page.goto('/pledge/shoutout')
    await page.getByLabel('Passcode').fill('nope')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.locator('.vol__error')).toHaveText('That passcode isn’t right.')
    await page.getByLabel('Passcode').fill('lab-pledge-test')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByLabel('First name')).toBeVisible()
    expect(serious(await new AxeBuilder({ page }).analyze())).toEqual([])
    await page.waitForTimeout(3500) // the 3-second spam minimum
    await page.getByLabel('First name').fill('E2E')
    await page.getByRole('button', { name: 'Send shout-out' }).click()
    await expect(page.getByRole('status')).toContainText('Sent for approval ✓')
  })

  test('390 px: no sideways scroll, banner sticks', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await expect(page.getByTestId('pledge-banner')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(await page.getByTestId('pledge-banner').evaluate((el) => getComputedStyle(el).position)).toBe('sticky')
  })
})

test.describe('pledge drive · off air', () => {
  test.skip(STATE !== 'offAir', 'seed the offAir state first')
  test('home: off-air hero with the next segment, radio button and market toggle', async ({ page }) => {
    await page.goto('/')
    const hero = page.getByTestId('pledge-hero-off')
    await expect(hero).toBeVisible()
    await expect(page.getByTestId('pledge-next')).toContainText('Live pledge drive returns')
    await expect(hero.getByRole('button', { name: /Play live radio|Pause live radio/ })).toBeVisible()
    await expect(hero.locator('.seg-control')).toBeVisible()
  })
})

test.describe('pledge drive · thank you', () => {
  test.skip(STATE !== 'ended', 'seed the ended state first')
  test('banner says Thank You', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('pledge-banner')).toContainText('Thank You')
  })
})
