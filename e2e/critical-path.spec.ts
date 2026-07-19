import { expect, test, type Page } from '@playwright/test'
import { SEED } from './seed'

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/')
  await page.getByLabel(/email/i).fill(email)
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
  await signIn(page, SEED.alice.email, SEED.alice.password)
  await expect(page.getByRole('heading', { name: /shared calendar/i })).toBeVisible()
  await expect(page.getByRole('button', { name: /^add event$/i }).first()).toBeVisible()
  await expect(page.getByTestId('desktop-week-view')).toBeAttached()
  await expect(page.getByTestId('mobile-day-view')).toBeAttached()
})

test('create and edit a normal event; notes hidden on cards', async ({ page }) => {
  await signIn(page, SEED.alice.email, SEED.alice.password)
  await openCreateEvent(page)
  const form = page.getByTestId('event-form')
  await form.getByRole('textbox', { name: /title/i }).fill('Park outing')
  await form.getByLabel(/event type/i).selectOption('outing')
  await form.getByLabel(/notes/i).fill('Bring sunscreen')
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
  await expect(page.locator('body')).not.toContainText('Bring sunscreen')
})

test('create appointment with provider fields', async ({ page }) => {
  await signIn(page, SEED.alice.email, SEED.alice.password)
  await openCreateEvent(page)
  const form = page.getByTestId('event-form')
  await form.getByLabel(/event type/i).selectOption('appointment')
  await form.getByRole('textbox', { name: /title/i }).fill('Dentist')
  await form.getByRole('textbox', { name: /provider name/i }).fill('Dr. Lee')
  await form.getByRole('textbox', { name: /type of visit/i }).fill('Cleaning')
  await form.getByRole('button', { name: /create event/i }).click()
  const details = page.getByRole('dialog')
  await expect(details.getByText(/dr\. lee/i).first()).toBeVisible({ timeout: 15_000 })
  await expect(details.getByText(/cleaning/i).first()).toBeVisible()
})

test('request substitute and claim as another member', async ({ page, browser }) => {
  await signIn(page, SEED.alice.email, SEED.alice.password)
  await openCreateEvent(page)
  const form = page.getByTestId('event-form')
  await form.getByRole('textbox', { name: /title/i }).fill('Coverage dinner')
  await form.getByLabel(/event type/i).selectOption('sunday_dinner')
  await form.getByLabel(/responsible member/i).selectOption({ label: 'Alice' })
  await form.getByRole('button', { name: /create event/i }).click()
  await expect(page.getByRole('dialog').getByText(/coverage dinner/i).first()).toBeVisible({
    timeout: 15_000,
  })

  page.once('dialog', (dialog) => dialog.accept('Traffic delay'))
  await page.getByRole('button', { name: /request a substitute/i }).click()
  await expect(page.getByRole('dialog').getByText(/substitute needed/i).first()).toBeVisible({
    timeout: 15_000,
  })
  await page.getByRole('button', { name: /^close$/i }).click()

  const bobContext = await browser.newContext()
  const bobPage = await bobContext.newPage()
  await signIn(bobPage, SEED.bob.email, SEED.bob.password)
  await expect(bobPage.getByRole('heading', { name: /needs coverage/i })).toBeVisible({
    timeout: 15_000,
  })
  await bobPage.getByRole('button', { name: /i can cover this/i }).first().click()
  await expect(bobPage.getByText(/covering for/i).first()).toBeVisible({ timeout: 15_000 })
  await bobContext.close()
})

test('mobile day view at a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page, SEED.alice.email, SEED.alice.password)
  await expect(page.getByTestId('mobile-day-view')).toBeVisible()
  await expect(page.getByRole('button', { name: /previous day/i })).toBeVisible()
  await expect(page.getByRole('button', { name: /next day/i })).toBeVisible()
})

test('sign out returns to invite-only sign-in', async ({ page }) => {
  await signIn(page, SEED.alice.email, SEED.alice.password)
  await signOut(page)
  await expect(page.getByText(/no public registration/i)).toBeVisible()
})
