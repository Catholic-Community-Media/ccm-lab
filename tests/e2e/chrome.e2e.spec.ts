import { expect, test } from '@playwright/test'
import { addLabCookie } from './helpers'

test.beforeEach(async ({ context, baseURL }) => addLabCookie(context, baseURL))

test('desktop header shows the main nav, a Give button and the logo', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Main' })
  // Main nav comes from the site board (seeded test board: About / Shows / Watch).
  await expect(nav.getByRole('link', { name: 'Watch', exact: true })).toBeVisible()
  await expect(nav.getByRole('button', { name: 'About' })).toBeVisible()
  await expect(page.getByRole('banner').getByRole('link', { name: 'Give' })).toBeVisible()
  await expect(page.getByRole('banner').getByRole('link', { name: 'Catholic Community Media', exact: true })).toHaveAttribute('href', '/')
  await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeHidden()
})

test('desktop header: vertical logo at the top of the page, horizontal once scrolled, and back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/listen')
  const header = page.locator('.site-header')
  const vertical = page.locator('.site-header__vertical')
  const horizontal = page.locator('.site-header__wordmark')
  await expect(header).toHaveAttribute('data-tall', 'true')
  await expect(vertical).toHaveCSS('opacity', '1')
  await expect(horizontal).toHaveCSS('opacity', '0')
  await expect(page.locator('.site-header__inner')).toHaveCSS('height', '112px')
  {
    const v = (await vertical.boundingBox())!
    const watch = (await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Watch', exact: true }).boundingBox())!
    expect(Math.abs(v.y + v.height / 2 - (watch.y + watch.height / 2))).toBeLessThanOrEqual(2)
  }
  await page.mouse.wheel(0, 600)
  await expect(header).toHaveAttribute('data-tall', 'false')
  await expect(horizontal).toHaveCSS('opacity', '1')
  await expect(vertical).toHaveCSS('opacity', '0')
  await expect(page.locator('.site-header__inner')).toHaveCSS('height', '64px')
  // The logo link stays inside the compact header (the faded vertical logo doesn't overhang it).
  const brand = (await page.locator('.site-header__brand').boundingBox())!
  const inner = (await page.locator('.site-header__inner').boundingBox())!
  expect(brand.y).toBeGreaterThanOrEqual(inner.y)
  expect(brand.y + brand.height).toBeLessThanOrEqual(inner.y + inner.height)
  // …and the horizontal logo is vertically centred on the nav text (within 2px), inside the header.
  const logo = (await horizontal.boundingBox())!
  const watch = (await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Watch', exact: true }).boundingBox())!
  expect(Math.abs(logo.y + logo.height / 2 - (watch.y + watch.height / 2))).toBeLessThanOrEqual(2)
  expect(logo.y + logo.height).toBeLessThanOrEqual(inner.y + inner.height)
  // The horizontal logo is the official artwork trimmed to its bounds, not the Penpot export whose 40px frame clipped the heart.
  const svg = await (await page.request.get('/brand/ccm-logo-horizontal-black.svg')).text()
  expect(svg).not.toContain('frame-clip')
  expect(svg).toContain('viewBox="10.7 78.1 671 103.6"')
  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(header).toHaveAttribute('data-tall', 'true')
})

test('desktop header: no transition when motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/listen')
  await expect(page.locator('.site-header__inner')).toHaveCSS('transition-duration', '0s')
})

test('footer shows the vertical logo with tagline', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('contentinfo').locator('.site-footer__logo img')).toHaveAttribute('src', '/brand/ccm-logo-vertical-white-tagline.svg')
})

test('footer shows the org and legal names and social links', async ({ page }) => {
  await page.goto('/')
  const footer = page.getByRole('contentinfo')
  await expect(footer).toContainText('Catholic Community Media')
  await expect(footer).toContainText('Catholic Community Radio')
  await expect(footer.getByRole('link', { name: /YouTube/i })).toHaveAttribute('href', /youtube\.com/)
})

test('external nav links open safely', async ({ page }) => {
  await page.goto('/')
  const ext = page.getByRole('navigation', { name: 'Quick links' }).locator('a[target="_blank"]').first()
  await expect(ext).toHaveAttribute('rel', /noopener/)
})

test('footer lists radio frequencies and the station legal details', async ({ page }) => {
  await page.goto('/')
  const footer = page.getByRole('contentinfo')
  const radio = footer.getByRole('region', { name: 'On your radio' })
  await expect(radio).toContainText('Baton Rouge')
  await expect(radio).toContainText('New Orleans')
  await expect(footer).toContainText('EIN 16-1769732')
  const badge = radio.getByRole('img', { name: 'We are an EWTN Radio Affiliate' })
  await badge.scrollIntoViewIfNeeded() // lazy image, far below the fold on the long home page
  await expect(badge).toBeVisible()
  await expect.poll(() => badge.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0)
  await expect(radio.getByRole('link', { name: 'We are an EWTN Radio Affiliate' })).toHaveAttribute('href', /ewtn\.com/)
  await expect(footer.getByRole('link', { name: 'WPYR', exact: true })).toHaveAttribute('href', /publicfiles\.fcc\.gov/)
  await expect(footer.getByRole('link', { name: 'WQNO', exact: true })).toHaveAttribute('href', /publicfiles\.fcc\.gov/)
})

test('footer link columns come from the board: In menu and Hidden pages show, Off pages do not', async ({ page }) => {
  await page.goto('/')
  const col = page.getByRole('contentinfo').getByRole('navigation', { name: 'Policies' })
  await expect(col.getByRole('link', { name: 'Footer Contact' })).toHaveAttribute('href', '/footer-contact')
  await expect(col.getByRole('link', { name: 'Privacy Notice' })).toHaveAttribute('href', '/privacy-notice')
  await expect(col.getByRole('link', { name: 'Footer Draft' })).toHaveCount(0)
})

test('footer links to the Terms of Use page', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('contentinfo').getByRole('link', { name: 'Terms of Use' }).click()
  await expect(page).toHaveURL(/\/terms$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Terms of Use' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Prohibited Activities' })).toBeVisible()
  await expect(page.getByRole('main').locator('ol').first().locator('li')).toHaveCount(24)
})
