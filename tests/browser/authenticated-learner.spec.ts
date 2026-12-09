import { expect, test } from '@playwright/test'

const supabaseUrl = process.env.E2E_SUPABASE_URL ?? ''
const publishableKey = process.env.E2E_SUPABASE_PUBLISHABLE_KEY ?? ''
const learnerEmail = process.env.E2E_LEARNER_EMAIL ?? ''
const learnerPassword = process.env.E2E_LEARNER_PASSWORD ?? ''
const mutationOptIn = process.env.E2E_ALLOW_TEST_MUTATIONS === 'true'
const productionProjectRef = 'kerjjriefofofqtlkfcx'

const hasSafeLearnerEnvironment =
  Boolean(supabaseUrl && publishableKey && learnerEmail && learnerPassword) &&
  mutationOptIn &&
  !supabaseUrl.includes(productionProjectRef)

test.describe('authenticated learner journey', () => {
  test('signs in, opens a lesson, submits an answer, and verifies learning progress UI', async ({ page }) => {
    test.skip(
      !hasSafeLearnerEnvironment,
      'Requires dedicated non-production E2E Supabase URL, learner credentials, and E2E_ALLOW_TEST_MUTATIONS=true.',
    )

    await page.goto('/?auth=signin')
    await page.getByLabel(/email address/i).fill(learnerEmail)
    await page.getByLabel(/^password$/i).fill(learnerPassword)
    await page.getByRole('button', { name: /^sign in/i }).click()

    await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('heading', { name: /learning paths/i })).toBeVisible({ timeout: 20_000 })

    // Ensure the test account has French selected, without changing it when
    // the isolated fixture is already configured for that language.
    const languageStatus = page.getByText('French · Active', { exact: true })
    if (!(await languageStatus.isVisible().catch(() => false))) {
      const chooseLanguage = page.getByRole('button', { name: /choose language|change language/i })
      await chooseLanguage.click()
      const frenchChoice = page.getByRole('button', { name: /French/ }).first()
      await expect(frenchChoice).toBeVisible()
      if (await frenchChoice.getAttribute('aria-pressed') !== 'true') {
        await frenchChoice.click()
      }
      await expect(languageStatus).toBeVisible({ timeout: 20_000 })
    }

    // Switch the selected course to French if the course selector is present.
    const frenchCourse = page.getByRole('button', { name: /French/ }).last()
    if (await frenchCourse.isVisible().catch(() => false)) await frenchCourse.click()

    await page.getByRole('link', { name: /Continue learning/i }).click()
    const lessonList = page.locator('#learning-paths article button')
    await expect(lessonList.first()).toBeVisible({ timeout: 20_000 })
    await lessonList.first().click()

    const lesson = page.locator('#lesson-content-area')
    await expect(lesson).toBeVisible()
    await expect(lesson.getByText('Learning journey', { exact: true })).toBeVisible()

    const exercise = page.locator('#lesson-exercise')
    await expect(exercise).toBeVisible({ timeout: 15_000 })
    await expect(exercise.getByRole('heading', { level: 3 })).toBeVisible()

    // Select an available multiple-choice answer and verify the application
    // returns learner feedback. The answer may be right or wrong; both paths
    // are meaningful browser journeys and must render an explanation/status.
    const choices = exercise.locator('button[aria-pressed]')
    await expect(choices.first()).toBeVisible()
    await choices.first().click()
    await exercise.getByRole('button', { name: /check answer/i }).click()

    await expect(
      exercise.getByText(/Correct answer|Not quite — try again/i),
    ).toBeVisible({ timeout: 15_000 })

    await expect(exercise.locator('div.mt-4.border-2')).toBeVisible()
    await page.getByRole('button', { name: /back to learning paths/i }).click()
    await expect(page.getByRole('heading', { name: /learning paths/i })).toBeVisible()
    await expect(page.getByText(/of \d+ completed/i).first()).toBeVisible()
  })
})
