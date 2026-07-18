import { expect, test } from '@playwright/test'

test('shows the invite-only sign-in page by default', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /sally's sunshine calendar/i })).toBeVisible()
  await expect(page.getByLabel(/email/i)).toBeVisible()
  await expect(page.getByLabel(/password/i)).toBeVisible()
  await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible()
  await expect(page.getByText(/no public registration/i)).toBeVisible()
})

test('supports keyboard focus on the sign-in form', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByLabel(/email/i)).toBeVisible()
  await page.getByLabel(/email/i).focus()
  await expect(page.getByLabel(/email/i)).toBeFocused()
})
