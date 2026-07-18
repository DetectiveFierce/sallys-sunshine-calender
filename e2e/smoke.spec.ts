import { expect, test } from '@playwright/test'

test('loads the application shell', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByRole('link', { name: /sally's sunshine calendar home/i }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: /shared calendar/i })).toBeVisible()
  await expect(page.getByRole('navigation', { name: /primary/i })).toBeVisible()
})

test('supports keyboard focus on primary actions', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  const focused = page.locator(':focus-visible')
  await expect(focused).toBeVisible()
})
