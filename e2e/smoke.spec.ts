import { expect, test } from '@playwright/test'

test('shows the invite-only sign-in page when signed out', async ({ page }) => {
  await page.goto('/')
  // May already be signed in from other serial tests if storage shared — force clear
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /sally's sunshine calendar/i })).toBeVisible()
  await expect(page.getByLabel(/email/i)).toBeVisible()
  await expect(page.getByLabel(/password/i)).toBeVisible()
  await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible()
  await expect(page.getByText(/no public registration/i)).toBeVisible()
})
