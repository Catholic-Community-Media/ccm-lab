import { expect, test } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

const SHOTS = '.superpowers/sdd/2026-11-16-ccm-lab-07c-staff-admin'

test('login screen: CCM logo, CCM Staff title, CCM favicon (light and dark)', async ({ page }) => {
  await page.goto('/admin/login')
  await expect(page.getByRole('img', { name: 'Catholic Community Media' })).toBeVisible()
  await expect(page).toHaveTitle(/CCM Staff/)
  await expect(page.locator('link[rel="icon"][href*="/brand/ccm-mark.svg"]')).toHaveCount(1)
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.reload()
  await expect(page.getByRole('img', { name: 'Catholic Community Media' })).toBeVisible()
  await page.screenshot({ path: `${SHOTS}/login-dark.png` })
})

test.describe('brand on our screens (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')

  test('site fonts on Home, the board and the editor chrome; gold primary buttons on Payload forms', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await signIn(page, 'editor')
    const font = (l: ReturnType<typeof page.locator>) => l.evaluate((el) => getComputedStyle(el).fontFamily)
    await expect.poll(() => font(page.getByRole('heading', { level: 1, name: 'Hello, E2E' }))).toContain('Barlow')
    await expect(page.locator('header img[alt="CCM"]')).toBeVisible()
    await page.goto('/admin/site')
    await expect.poll(() => font(page.getByRole('heading', { level: 1, name: 'Menu & pages' }))).toContain('Barlow')
    const story = (await (await page.request.get('/api/pages?where[url][equals]=our-story&depth=0&draft=true')).json()).docs[0]
    await page.goto(`/admin/page-editor?page=${story.id}&from=home`)
    await expect.poll(() => font(page.getByRole('button', { name: 'Save draft' }))).toContain('Nunito Sans')
    // A primary button on a Payload screen is gold (a probe button: real Save buttons start disabled until the form changes).
    await page.goto('/admin/collections/scheduleOverrides/create')
    await page.evaluate(() => { const b = document.createElement('button'); b.id = 'gold-probe'; b.className = 'btn btn--style-primary'; b.textContent = 'x'; document.body.append(b) })
    await expect(page.locator('#gold-probe')).toHaveCSS('background-color', 'rgb(255, 189, 0)')
    await expect(page.locator('#gold-probe')).toHaveCSS('color', 'rgb(11, 18, 32)')
  })
})
