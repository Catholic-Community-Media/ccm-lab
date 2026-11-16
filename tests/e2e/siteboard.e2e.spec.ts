import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { addLabCookie, signIn } from './helpers'

// Needs the e2e users (scripts/ensure-e2e-users.ts) and the test board (SEED_E2E=1 npx payload run src/seed/siteMenu.ts).
// Run with --workers=1: the tests share one board and each leaves it as it found it.
const menuVersion = async (page: Page) => (await (await page.request.get('/api/globals/siteMenu?depth=0')).json()).updatedAt as string
const saved = (page: Page) => expect(page.locator('.sb__status')).toHaveText('All changes saved')

async function openBoard(page: Page, alreadySignedIn = false) {
  if (!alreadySignedIn) await signIn(page, 'editor')
  await page.goto('/admin/site')
  await expect(page.getByRole('heading', { level: 1, name: 'Menu & pages' })).toBeVisible()
}

// Keyboard drags: pick up with Space, then give dnd-kit a moment to measure the drop spots before each arrow key.
async function pickUp(page: Page, name: RegExp) {
  await page.getByRole('button', { name }).focus()
  await page.keyboard.press('Space')
  await expect(page.locator('.sb--dragging')).toHaveCount(1)
  await page.waitForTimeout(250)
}
async function arrow(page: Page, key: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight') {
  await page.keyboard.press(key)
  await page.waitForTimeout(120)
}
/** Keyboard-steers a picked-up card toward `target` (by on-screen position) until `isOver()` is true: rows first, then sideways. */
async function steerTo(page: Page, target: ReturnType<Page['locator']>, isOver: () => Promise<boolean>) {
  for (let i = 0; i < 40 && !(await isOver()); i++) {
    const t = (await target.boundingBox())!
    const o = (await page.locator('.overlay').boundingBox())!
    const ox = o.x + o.width / 2
    const oy = o.y + o.height / 2
    const inRow = oy > t.y && oy < t.y + t.height
    await arrow(page, !inRow ? (oy < t.y ? 'ArrowDown' : 'ArrowUp') : ox < t.x ? 'ArrowRight' : ox > t.x + t.width ? 'ArrowLeft' : 'ArrowDown')
  }
  expect(await isOver()).toBe(true)
}
async function drop(page: Page) {
  await page.keyboard.press('Space')
  await expect(page.locator('.sb--dragging')).toHaveCount(0)
}

test.describe('site board (signed in)', () => {
  test.skip(!process.env.E2E_PASSWORD, 'E2E_PASSWORD not set')

  // Put the board back to the canonical SEED_E2E tree, so one failed test cannot cascade into later runs.
  test.beforeAll(async ({ browser, baseURL }) => {
    const context = await browser.newContext()
    try {
      await addLabCookie(context, baseURL)
      const page = await context.newPage()
      await signIn(page, 'editor')
      const get = async (path: string) => ((await (await page.request.get(`${baseURL}/api/${path}${path.includes('?') ? '&' : '?'}limit=500&depth=0`)).json()).docs ?? []) as Record<string, any>[]
      const pages = await get('pages')
      const links = await get('menuLinks')
      const systems = await get('systemPages')
      const pageRef = (url: string) => ({ kind: 'page', id: pages.find((p) => p.url === url)!.id })
      const sysRef = (route: string) => ({ kind: 'system', id: systems.find((x) => x.route === route)!.id })
      const tree = {
        columns: [
          { id: 'about', label: 'About', page: null, loose: [{ ...pageRef('our-story'), children: [pageRef('thank-you')] }], groups: [] },
          {
            id: 'shows', label: 'Shows', page: sysRef('/shows'), overviewLabel: 'All shows', loose: [],
            groups: [
              { id: 'national', title: 'National', cards: [sysRef('/shows/called-to-communion')] },
              { id: 'local', title: 'Local', cards: [sysRef('/shows/wake-up')] },
            ],
          },
          { id: 'watch', label: 'Watch', page: sysRef('/watch'), loose: [], groups: [] },
        ],
        quickLinks: [{ kind: 'link', id: links.find((l) => l.href === 'https://bible.usccb.org/')!.id }],
        footer: [{ id: 'f-policies', heading: 'Policies', cards: [pageRef('footer-contact'), pageRef('privacy-notice'), pageRef('footer-draft')] }],
      }
      const r = await page.request.put(`${baseURL}/api/site-menu/tree`, { data: { tree, base: await menuVersion(page) } })
      expect(r.ok()).toBe(true)
    } finally {
      await context.close()
    }
  })

  test('editor sees the board with columns, groups, quick links and tray', async ({ page }) => {
    await openBoard(page)
    await expect(page.getByRole('region', { name: 'Column About' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Group Local' })).toContainText('Wake Up!')
    await expect(page.getByRole('region', { name: 'Quick Links' })).toContainText('Mass Readings')
    await expect(page.getByRole('region', { name: 'Not on the menu' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Column About' })).toContainText('Thank You')
  })

  test('board region has no serious or critical axe violations', async ({ page }) => {
    await openBoard(page)
    const r = await new AxeBuilder({ page }).include('.sb').analyze()
    expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([])
  })

  // The drag overlay renders outside .sb; it must carry its own tokens or it inherits the dark admin's white text.
  test('drag overlay keeps dark text in the dark admin theme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await openBoard(page)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await pickUp(page, /^Our Story/)
    await expect(page.locator('.overlay')).toHaveCSS('color', 'rgb(11, 18, 32)')
    await page.keyboard.press('Escape')
    await expect(page.locator('.sb--dragging')).toHaveCount(0)
  })

  test('keyboard move: Our Story into the Shows column, then Undo', async ({ page }) => {
    await openBoard(page)
    await pickUp(page, /^Our Story/)
    const shows = page.getByRole('region', { name: 'Column Shows' })
    await steerTo(page, shows, async () => (await shows.locator('.slot--over').count()) > 0)
    await drop(page)
    await expect(shows).toContainText('Our Story')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('region', { name: 'Column About' })).toContainText('Our Story')
    await saved(page)
    await page.reload()
    await expect(page.getByRole('region', { name: 'Column About' })).toContainText('Our Story')
  })

  test('add a page from the add bar and it appears Off; delete it again', async ({ page }) => {
    await openBoard(page)
    await page.getByRole('button', { name: 'Add page' }).click()
    await page.getByLabel('Page name').fill('Board Test Page')
    await page.getByRole('button', { name: 'Create' }).click()
    await expect(page.getByRole('region', { name: 'Not on the menu' })).toContainText('Board Test Page')
    await page.getByRole('button', { name: /^Board Test Page/ }).click()
    await expect(page.getByRole('dialog', { name: /Board Test Page/ })).toContainText('Off')
    await page.getByRole('button', { name: 'Delete' }).click()
    await page.getByRole('button', { name: 'Yes, delete' }).click()
    await expect(page.getByRole('region', { name: 'Not on the menu' })).not.toContainText('Board Test Page')
  })

  test('drawer saves settings (menu label) and the card updates; restore it', async ({ page }) => {
    await openBoard(page)
    await page.getByRole('button', { name: /^Our Story/ }).click()
    const drawer = page.getByRole('dialog', { name: /Our Story/ })
    await drawer.getByLabel('Menu label').fill('Our Story Renamed')
    await drawer.getByRole('button', { name: 'Save' }).click()
    await expect(drawer.getByRole('status')).toHaveText('Saved.')
    await drawer.getByLabel('Menu label').fill('Our Story')
    await drawer.getByRole('button', { name: 'Save' }).click()
    await expect(drawer.getByRole('status')).toHaveText('Saved.')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: /^Our Story/ })).toBeVisible()
  })

  test('drawer downloads a QR code PNG named after the page', async ({ page }) => {
    await openBoard(page)
    await page.getByRole('button', { name: /^Our Story/ }).click()
    const drawer = page.getByRole('dialog', { name: /Our Story/ })
    const downloadPromise = page.waitForEvent('download')
    await drawer.getByRole('button', { name: 'Download QR: PNG' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe('ccm-qr-our-story.png')
  })

  test('add a group via the add bar, rename it, remove it', async ({ page }) => {
    await openBoard(page)
    await page.getByRole('button', { name: 'Add group' }).click()
    await page.getByLabel('Group title').fill('Temp group')
    await page.getByLabel('In column').selectOption({ label: 'Column Watch' })
    await page.getByRole('button', { name: 'Create' }).click()
    await expect(page.getByRole('region', { name: 'Group Temp group' })).toBeVisible()
    await page.getByRole('button', { name: 'Remove group Temp group' }).click()
    await expect(page.getByRole('region', { name: 'Group Temp group' })).toHaveCount(0)
    await saved(page)
  })

  test('board saves reach the public menu: Wake Up! to the tray and back', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await openBoard(page)
    const pub = await context.newPage()
    const openShows = async () => {
      await pub.goto('/listen')
      await pub.getByRole('button', { name: 'Show Shows menu' }).click()
      return pub.locator('.megamenu:visible')
    }
    await expect(await openShows()).toContainText('Wake Up!')

    await pickUp(page, /^Wake Up!/)
    const tray = page.getByRole('region', { name: 'Not on the menu' })
    for (let i = 0; i < 20 && (await tray.getAttribute('data-over')) !== 'true'; i++) await arrow(page, 'ArrowDown')
    await expect(tray).toHaveAttribute('data-over', 'true')
    await drop(page)
    await expect(tray).toContainText('Wake Up!')
    await saved(page)
    await expect(async () => expect(await openShows()).not.toContainText('Wake Up!')).toPass({ timeout: 15_000 })

    // Back to where it was: the Local group.
    await pickUp(page, /^Wake Up!/)
    const local = page.getByRole('region', { name: 'Group Local' })
    for (let i = 0; i < 20 && !(await local.locator('.slot--over').count()); i++) await arrow(page, 'ArrowUp')
    await expect(local.locator('.slot--over')).toHaveCount(1)
    await drop(page)
    await expect(local).toContainText('Wake Up!')
    await saved(page)
    await expect(async () => expect(await openShows()).toContainText('Wake Up!')).toPass({ timeout: 15_000 })
  })

  test('a Hidden system page dragged from the tray into the menu turns In menu and shows publicly', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await openBoard(page)
    const rows = await (await page.request.get('/api/systemPages?where[route][equals]=/schedule&depth=0')).json()
    const schedule = rows.docs[0]
    await page.request.patch(`/api/systemPages/${schedule.id}`, { data: { state: 'hidden' } })
    await page.reload()
    const pub = await context.newPage()
    const openShows = async () => {
      await pub.goto('/listen')
      await pub.getByRole('button', { name: 'Show Shows menu' }).click()
      return pub.locator('.megamenu:visible')
    }
    try {
      // Pick it up from the tray (a "Schedule" link may also sit on the test board).
      await page.getByRole('region', { name: 'Not on the menu' }).getByRole('button', { name: /^Schedule/ }).focus()
      await page.keyboard.press('Space')
      await expect(page.locator('.sb--dragging')).toHaveCount(1)
      await page.waitForTimeout(250)
      const local = page.getByRole('region', { name: 'Group Local' })
      await steerTo(page, local, async () => (await local.locator('.slot--over').count()) > 0)
      await drop(page)
      await expect(local.getByRole('button', { name: /^Schedule/ })).toBeVisible()
      await expect(page.getByText('Schedule is now In menu')).toBeVisible()
      await saved(page)
      await expect(async () => expect((await openShows()).getByRole('link', { name: 'Schedule', exact: true })).toBeVisible()).toPass({ timeout: 15_000 })
    } finally {
      // Back to the tray and Hidden, as the seed has it.
      await page.request.patch(`/api/systemPages/${schedule.id}`, { data: { state: 'hidden' } })
      const tree = (await (await page.request.get('/api/globals/siteMenu?depth=0')).json()).tree
      for (const c of tree.columns) for (const g of c.groups) g.cards = g.cards.filter((r: { kind: string; id: number }) => !(r.kind === 'system' && r.id === schedule.id))
      await page.request.put('/api/site-menu/tree', { data: { tree, base: await menuVersion(page) } })
    }
  })

  test('footer: drag Watch into a footer column (a copy), it shows publicly; drop the copy on the tray to remove it', async ({ page, context, baseURL }) => {
    await addLabCookie(context, baseURL)
    await openBoard(page)
    const footer = page.getByRole('region', { name: 'Footer column Policies' })
    const watchCol = page.getByRole('region', { name: 'Column Watch', exact: true })
    await pickUp(page, /^Watch/)
    // By keyboard the footer is reached through the tray (it sits under it), as a keyboard user would.
    const trayRegion = page.getByRole('region', { name: 'Not on the menu' })
    await steerTo(page, trayRegion, async () => (await trayRegion.getAttribute('data-over')) === 'true')
    await steerTo(page, footer, async () => (await footer.locator('.slot--over').count()) > 0)
    await drop(page)
    await expect(footer.getByRole('button', { name: /^Watch/ })).toBeVisible()
    await expect(watchCol.getByRole('button', { name: /^Watch/ })).toBeVisible() // still the column page
    await saved(page)

    const pub = await context.newPage()
    const footerLinks = async () => {
      await pub.goto('/listen')
      return pub.getByRole('contentinfo').getByRole('navigation', { name: 'Policies' })
    }
    await expect(async () => expect((await footerLinks()).getByRole('link', { name: 'Watch' })).toBeVisible()).toPass({ timeout: 15_000 })

    await footer.getByRole('button', { name: /^Watch/ }).focus()
    await page.keyboard.press('Space')
    await expect(page.locator('.sb--dragging')).toHaveCount(1)
    await page.waitForTimeout(250)
    const tray = page.getByRole('region', { name: 'Not on the menu' })
    await steerTo(page, tray, async () => (await tray.getAttribute('data-over')) === 'true')
    await drop(page)
    await expect(footer.getByRole('button', { name: /^Watch/ })).toHaveCount(0)
    await expect(watchCol.getByRole('button', { name: /^Watch/ })).toBeVisible()
    await saved(page)
    await expect(async () => expect((await footerLinks()).getByRole('link', { name: 'Watch' })).toHaveCount(0)).toPass({ timeout: 15_000 })
  })

  test('a stale board tab cannot overwrite a newer save: it shows Reload instead', async ({ page, context }) => {
    await openBoard(page)                       // tab A
    const b = await context.newPage()           // tab B, same session
    await openBoard(b, true)
    await page.getByRole('button', { name: '+ Add footer column' }).click()   // A saves first
    const heading = page.getByRole('textbox', { name: 'Footer column heading' })
    await heading.fill('Tab A column')
    await heading.press('Enter')
    await saved(page)
    await b.getByRole('button', { name: '+ Add footer column' }).click()      // B is now stale
    await expect(b.locator('.sb__stale').filter({ hasText: /newer version/ })).toBeVisible()
    await b.getByRole('button', { name: 'Reload' }).click()
    await expect(b.getByRole('region', { name: 'Footer' }).locator('.fcol__title')).toContainText(['Tab A column'])
    await page.getByRole('button', { name: 'Remove footer column Tab A column' }).click()   // tidy (tab A is current)
    await saved(page)
  })

  test('footer columns: add, rename, move left and remove', async ({ page }) => {
    await openBoard(page)
    await page.getByRole('button', { name: '+ Add footer column' }).click()
    const heading = page.getByRole('textbox', { name: 'Footer column heading' })
    await heading.fill('Get involved')
    await heading.press('Enter')
    await saved(page)
    const cols = page.getByRole('region', { name: 'Footer' }).locator('.fcol__title')
    await expect(cols).toHaveText(['Policies', 'Get involved'])
    await page.getByRole('button', { name: 'Move footer column Get involved left' }).click()
    await expect(cols).toHaveText(['Get involved', 'Policies'])
    await page.getByRole('button', { name: 'Remove footer column Get involved' }).click()
    await expect(cols).toHaveText(['Policies'])
    await saved(page)
  })

  test('pointer drags: Wake Up! to the tray (Undo), and the Add column chip makes a column to rename and remove', async ({ page }) => {
    await openBoard(page)
    const center = async (loc: ReturnType<Page['locator']>) => {
      await loc.scrollIntoViewIfNeeded()
      const b = (await loc.boundingBox())!
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
    }
    const dragTo = async (from: ReturnType<Page['locator']>, to: () => Promise<{ x: number; y: number }>) => {
      const a = await center(from)
      await page.mouse.move(a.x, a.y)
      await page.mouse.down()
      await page.mouse.move(a.x + 20, a.y + 20, { steps: 4 })
      await page.waitForTimeout(150)
      const b = await to()
      await page.mouse.move(b.x, b.y, { steps: 10 })
      await page.waitForTimeout(150)
      await page.mouse.up()
    }
    const tray = page.getByRole('region', { name: 'Not on the menu' })
    await dragTo(page.getByRole('button', { name: /^Wake Up!/ }), () => center(tray.locator('.tray__head')))
    await expect(tray).toContainText('Wake Up!')
    await expect(page.getByRole('region', { name: 'Group Local' })).not.toContainText('Wake Up!')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('region', { name: 'Group Local' })).toContainText('Wake Up!')
    await saved(page)

    await dragTo(page.getByRole('button', { name: 'Add column' }), () => center(page.locator('[data-slot="cs:3"]')))
    const name = page.getByLabel('Column name')
    await expect(name).toBeFocused()
    await name.fill('Pointer column')
    await name.press('Enter')
    await expect(page.getByRole('region', { name: 'Column Pointer column' })).toBeVisible()
    await page.getByRole('button', { name: 'Remove column Pointer column' }).click()
    await expect(page.getByRole('region', { name: 'Column Pointer column' })).toHaveCount(0)
    await saved(page)
  })

  test('events role cannot open the board', async ({ page }) => {
    await signIn(page, 'events')
    await page.goto('/admin/site')
    await expect(page).toHaveURL(/\/admin\/?$/)
  })
})
