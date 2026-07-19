import { expect, test, type Page } from '@playwright/test'
import { SEED } from './seed'

async function signIn(page: Page, username = SEED.username, password = SEED.password) {
  await page.goto('/')
  await page.getByLabel(/username/i).fill(username)
  await page.getByLabel(/password/i).fill(password)
  await page.getByRole('button', { name: /^sign in$/i }).click()
  await expect(page.getByRole('heading', { name: /shared calendar/i })).toBeVisible({
    timeout: 15_000,
  })
}

async function openCreateEvent(page: Page) {
  await page.getByRole('button', { name: /^add event$/i }).first().click()
  await expect(page.getByTestId('event-form')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByRole('textbox', { name: /title/i })).toBeVisible()
}

async function signOut(page: Page) {
  await page.getByRole('button', { name: /sign out/i }).click()
  await expect(page.getByRole('button', { name: /^sign in$/i })).toBeVisible()
}

test.describe.configure({ mode: 'serial' })

test('sign in and view the shared calendar', async ({ page }) => {
  await signIn(page)
  await expect(page.getByRole('heading', { name: /shared calendar/i })).toBeVisible()
  await expect(page.getByRole('button', { name: /^add event$/i }).first()).toBeVisible()
  await expect(page.getByTestId('desktop-week-view')).toBeAttached()
  await expect(page.getByTestId('mobile-day-view')).toBeAttached()
})

test('create and edit a normal event; notes visible in details', async ({ page }) => {
  await signIn(page)
  await openCreateEvent(page)
  const form = page.getByTestId('event-form')
  await form.getByRole('textbox', { name: /title/i }).fill('Park outing')
  await form.getByLabel(/event type/i).selectOption('outing')
  await form.getByRole('textbox', { name: /notes/i }).fill('Bring sunscreen')
  await form.getByRole('button', { name: /create event/i }).click()

  const details = page.getByRole('dialog')
  await expect(page.getByTestId('event-notes')).toHaveText(/bring sunscreen/i, { timeout: 15_000 })
  await expect(details.getByText(/park outing/i).first()).toBeVisible()

  await page.getByRole('button', { name: /^edit$/i }).click()
  await expect(page.getByTestId('event-form')).toBeVisible()
  await page.getByTestId('event-form').getByRole('textbox', { name: /title/i }).fill('Park outing (edited)')
  await page.getByTestId('event-form').getByRole('button', { name: /save changes/i }).click()
  await expect(page.getByRole('dialog').getByText(/park outing \(edited\)/i).first()).toBeVisible({
    timeout: 15_000,
  })

  await page.getByRole('button', { name: /^close$/i }).click()
  await expect(page.getByTestId('event-notes')).toHaveCount(0)
})

test('create appointment without extra required fields', async ({ page }) => {
  await signIn(page)
  await openCreateEvent(page)
  const form = page.getByTestId('event-form')
  await form.getByLabel(/event type/i).selectOption('appointment')
  await form.getByRole('textbox', { name: /title/i }).fill('Dentist')
  await form.getByRole('button', { name: /create event/i }).click()
  const details = page.getByRole('dialog')
  await expect(details.getByText(/dentist/i).first()).toBeVisible({ timeout: 15_000 })
})

test('request a substitute with the shared account', async ({ page }) => {
  await signIn(page)
  await openCreateEvent(page)
  const form = page.getByTestId('event-form')
  await form.getByRole('textbox', { name: /title/i }).fill('Coverage dinner')
  await form.getByLabel(/event type/i).selectOption('sunday_dinner')
  // Assignment defaults to the signed-in account for coverage actions.
  await form.getByRole('button', { name: /create event/i }).click()
  await expect(page.getByRole('dialog').getByText(/coverage dinner/i).first()).toBeVisible({
    timeout: 15_000,
  })

  await page.getByRole('button', { name: /request a substitute/i }).click()
  await expect(page.getByTestId('coverage-request-form')).toBeVisible()
  await page.getByLabel(/message for the family/i).fill('Traffic delay')
  await page.getByRole('button', { name: /send substitute request/i }).click()
  await expect(page.getByRole('dialog').getByText(/substitute needed/i).first()).toBeVisible({
    timeout: 15_000,
  })
  // Single shared account cannot claim its own request.
  await expect(page.getByRole('button', { name: /i can cover this/i })).toHaveCount(0)
  await page.getByRole('button', { name: /^close$/i }).click()
  await expect(page.getByRole('heading', { name: /needs coverage/i })).toBeVisible()
  await expect(page.getByText(/traffic delay/i)).toBeVisible()
})

test('mobile day view at a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page)

  const dayView = page.getByTestId('mobile-day-view')
  await expect(dayView).toBeVisible()
  await expect(page.getByTestId('desktop-week-view')).toBeHidden()

  // Day navigation is the phone chrome; week controls stay desktop-only.
  await expect(page.getByRole('button', { name: /previous day/i })).toBeVisible()
  await expect(page.getByRole('button', { name: /next day/i })).toBeVisible()
  await expect(page.getByRole('button', { name: /previous week/i })).toBeHidden()
  await expect(page.getByRole('button', { name: /next week/i })).toBeHidden()

  // Sticky header actions must fit without sideways page scroll.
  const noHorizontalOverflow = await page.evaluate(() => {
    const doc = document.documentElement
    return doc.scrollWidth <= doc.clientWidth + 1
  })
  expect(noHorizontalOverflow).toBe(true)

  await expect(page.getByRole('button', { name: /^add event$/i }).first()).toBeVisible()
  await page.getByRole('button', { name: /^add event$/i }).first().click()
  const form = page.getByTestId('event-form')
  await expect(form).toBeVisible()

  // Full-height sheet: form must remain scrollable so submit stays reachable.
  await expect(page.getByRole('button', { name: /create event/i })).toBeVisible()
  await form.getByRole('textbox', { name: /title/i }).fill('Mobile walk')
  await form.getByRole('button', { name: /create event/i }).click()
  await expect(page.getByRole('dialog').getByText(/mobile walk/i).first()).toBeVisible({
    timeout: 15_000,
  })
})

test('sign out returns to username/password sign-in', async ({ page }) => {
  await signIn(page)
  await signOut(page)
  await expect(page.getByText(/no public registration/i)).toBeVisible()
  await expect(page.getByLabel(/username/i)).toBeVisible()
})

test('rejects wrong password', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel(/username/i).fill('user')
  await page.getByLabel(/password/i).fill('wrong-password')
  await page.getByRole('button', { name: /^sign in$/i }).click()
  await expect(page.getByRole('alert')).toContainText(/username or password is incorrect/i)
})
