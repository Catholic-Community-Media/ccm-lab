import { expect, test } from '@playwright/test'

test('admin login screen loads', async ({ page }) => {
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin/)
  await expect(page.locator('form')).toBeVisible()
})

// Signed-in admin tests need the users from `E2E_PASSWORD=… npx payload run scripts/ensure-e2e-users.ts`.
const PASSWORD = process.env.E2E_PASSWORD
async function signIn(page: import('@playwright/test').Page, role: 'admin' | 'editor' | 'events') {
  await page.goto('/admin/login')
  await page.getByLabel('Email').fill(`e2e-${role}@example.test`)
  await page.getByLabel('Password').fill(PASSWORD!)
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/admin\/?$/)
}

test.describe('admin schedule (signed in)', () => {
  test.skip(!PASSWORD, 'E2E_PASSWORD not set')

  test('admin: dashboard shows schedule status; calendar lists Wake Up! with an edit link', async ({ page }) => {
    await signIn(page, 'admin')
    await expect(page.getByRole('region', { name: 'Schedule status' })).toContainText('EWTN import')
    await page.goto('/admin/schedule')
    await expect(page.getByRole('heading', { level: 1, name: 'Schedule' })).toBeVisible()
    const wake = page.locator('.sched__item[data-source="local"]', { hasText: 'Wake Up!' }).first()
    await expect(wake.getByRole('link')).toHaveAttribute('href', /\/admin\/collections\/scheduleSlots\//)
  })

  test('editor: sees the Schedule group and can open the create form', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/admin/schedule')
    await expect(page.getByRole('link', { name: 'Add weekly slot' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Weekly slots' }).first()).toBeVisible()
    await page.goto('/admin/collections/scheduleSlots/create')
    await expect(page.getByLabel('Title')).toBeVisible()
  })

  test('events role cannot create schedule slots', async ({ page }) => {
    await signIn(page, 'events')
    await page.goto('/admin/collections/scheduleSlots/create')
    await expect(page.getByLabel('Title')).toHaveCount(0)
    // The calendar view redirects non-editors back to the dashboard, and the nav link is absent.
    await page.goto('/admin/schedule')
    await expect(page).not.toHaveURL(/\/admin\/schedule/)
    await expect(page.getByRole('link', { name: 'Schedule calendar' })).toHaveCount(0)
  })
})
