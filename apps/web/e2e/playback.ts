import { expect, type Page } from '@playwright/test'

export async function playAndOpenQuality(page: Page) {
  const media = page.locator('video')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect
    .poll(() => media.evaluate((video: HTMLVideoElement) => video.currentTime))
    .toBeGreaterThan(0)
  await page.keyboard.press('k')
  await expect(media).toHaveJSProperty('paused', true)
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('menuitem', { name: /Quality/ }).click()
}
