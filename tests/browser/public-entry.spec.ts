import { expect, test } from '@playwright/test'

test.describe('public learner entry points', () => {
  test('landing page renders and its primary action opens student registration', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('heading', { name: /learn a language\./i })).toBeVisible()
    await expect(page.getByRole('button', { name: /start learning/i })).toBeVisible()

    await page.getByRole('button', { name: /start learning/i }).click()

    await expect(page.getByRole('heading', { name: /student registration/i })).toBeVisible()
    await expect(page.getByLabel(/full name/i)).toBeVisible()
    await expect(page.getByLabel(/^age$/i)).toBeVisible()
    await expect(page.getByLabel(/mobile number/i)).toBeVisible()
    await expect(page.getByLabel(/email address/i)).toBeVisible()
    await expect(page.getByLabel(/^password$/i)).toBeVisible()
  })

  test('sign-in deep link renders the student sign-in form without contacting an auth service', async ({ page }) => {
    await page.goto('/?auth=signin')

    await expect(page.getByRole('heading', { name: /student sign in/i })).toBeVisible()
    await expect(page.getByLabel(/email address/i)).toBeVisible()
    await expect(page.getByLabel(/^password$/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /^sign in/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /forgot password/i })).toBeVisible()
  })

  test('admin sign-in deep link renders the restricted administrator form', async ({ page }) => {
    await page.goto('/?auth=signin&audience=admin')

    await expect(page.getByRole('heading', { name: /administrator sign in/i })).toBeVisible()
    await expect(page.getByText(/restricted access for the authorized administrator account/i)).toBeVisible()
    await expect(page.getByLabel(/email address/i)).toBeVisible()
    await expect(page.getByLabel(/^password$/i)).toBeVisible()
  })

  test('landing page remains usable at the mobile viewport', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-chromium', 'Mobile viewport coverage runs in the mobile Chromium project')

    await page.goto('/')
    await expect(page.getByRole('heading', { name: /learn a language\./i })).toBeVisible()
    await expect(page.getByRole('button', { name: /start learning/i })).toBeVisible()

    const documentWidth = await page.locator('body').evaluate(element => element.scrollWidth)
    const viewportWidth = page.viewportSize()?.width ?? 0
    expect(documentWidth).toBeLessThanOrEqual(viewportWidth)
  })

  test('tablet navigation opens and the registration layout has no horizontal overflow', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'tablet-chromium', 'Tablet coverage runs in the tablet Chromium project')

    await page.goto('/')
    const menuButton = page.getByRole('button', { name: /open site navigation/i })
    await expect(menuButton).toBeVisible()
    await menuButton.click()

    const mobileNavigation = page.getByRole('navigation', { name: /mobile navigation/i })
    await expect(mobileNavigation).toBeVisible()
    await expect(mobileNavigation.getByRole('link', { name: /learning path/i })).toBeVisible()

    await mobileNavigation.getByRole('button', { name: /student registration/i }).click()
    await expect(page.getByRole('heading', { name: /student registration/i })).toBeVisible()
    await expect(page.getByLabel(/full name/i)).toBeVisible()
    await expect(page.getByLabel(/email address/i)).toBeVisible()

    const documentWidth = await page.locator('body').evaluate(element => element.scrollWidth)
    const viewportWidth = page.viewportSize()?.width ?? 0
    expect(documentWidth).toBeLessThanOrEqual(viewportWidth)
  })
})
