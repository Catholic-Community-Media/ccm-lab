import type { BrowserContext } from '@playwright/test'
import { LAB_COOKIE, passcodeToken } from '../../src/lib/labGate'

// Against a deployed site the real passcode comes from LAB_PASSCODE; locally the dev server uses 'test-pass'.
export function labPasscode(): string {
  return process.env.PLAYWRIGHT_BASE_URL ? (process.env.LAB_PASSCODE ?? '') : 'test-pass'
}

export async function addLabCookie(context: BrowserContext, baseURL: string | undefined) {
  await context.addCookies([{ name: LAB_COOKIE, value: await passcodeToken(labPasscode()), url: baseURL! }])
}

/** Serve non-localhost .mp3 requests from a local fixture WITH byte-range support, so seeking works like a real host. */
export async function routeSeekableMp3(page: import('@playwright/test').Page, file = 'public/test-fixtures/tone.mp3') {
  const { readFileSync } = await import('node:fs')
  const body = readFileSync(file)
  await page.route((url) => url.hostname !== 'localhost' && /\.mp3(\?|$)/i.test(url.href), (route) => {
    const m = /bytes=(\d+)-(\d*)/.exec(route.request().headers()['range'] ?? '')
    if (!m) return route.fulfill({ status: 200, body, headers: { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Length': String(body.length) } })
    const start = Number(m[1])
    const end = m[2] ? Math.min(Number(m[2]), body.length - 1) : body.length - 1
    return route.fulfill({
      status: 206,
      body: body.subarray(start, end + 1),
      headers: { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${body.length}`, 'Content-Length': String(end - start + 1) },
    })
  })
}

// Signed-in tests need the users from `E2E_PASSWORD=… npx payload run scripts/ensure-e2e-users.ts`.
export async function signIn(page: import('@playwright/test').Page, role: 'admin' | 'editor' | 'events') {
  const { expect } = await import('@playwright/test')
  await page.goto('/admin/login')
  await page.getByLabel('Email').fill(`e2e-${role}@example.test`)
  await page.getByLabel('Password').fill(process.env.E2E_PASSWORD!)
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/admin\/?$/)
}
