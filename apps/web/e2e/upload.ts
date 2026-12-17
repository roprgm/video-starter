import { expect, type Page } from '@playwright/test'

export async function videoFile(page: Page, name = 'fixture.mp4', fps?: number, start?: number) {
  // Load the generator through Vite so WebCodecs runs in the same Chrome session as the test.
  const bytes = await page.evaluate(
    async ({ path, fps, start }) => {
      const { createClip }: typeof import('./clip') = await import(path)
      return createClip(fps, start)
    },
    { path: '/e2e/clip.ts', fps, start },
  )

  return { name, mimeType: 'video/mp4', buffer: Buffer.from(bytes) }
}

export async function uploadPublicVideo(page: Page, name: string) {
  await page.goto('/uploads')
  await page.locator('input[type=file]').setInputFiles(await videoFile(page, name))
  await page.getByRole('combobox', { name: 'Visibility' }).click()
  await page.getByRole('option', { name: 'Public', exact: true }).click()
  await page.getByRole('button', { name: 'Upload 1 video', exact: true }).click()
  await expect(page.getByText('Ready', { exact: true })).toBeVisible({ timeout: 35000 })

  const href = await page.getByRole('link', { name: 'View video' }).getAttribute('href')
  if (!href?.startsWith('/videos/')) {
    throw new Error('Missing link to the uploaded video.')
  }
  return href.slice('/videos/'.length)
}
