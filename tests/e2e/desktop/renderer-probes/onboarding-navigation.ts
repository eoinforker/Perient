import { expect, type Page } from '@playwright/test'

/** On setup's second step, picks a plain agent in a chat or a terminal. */
export async function chooseOnboardingHelper(
  page: Page,
  surface: 'chat' | 'terminal'
): Promise<void> {
  const modal = page.locator('[data-onboarding-modal]')
  await expect(modal.getByRole('heading', { name: 'Who should help first?' })).toBeVisible()
  const option = modal.getByRole('radio', { name: new RegExp(`${surface}$`) })
  await option.click()
  await expect(option).toBeChecked()
}
