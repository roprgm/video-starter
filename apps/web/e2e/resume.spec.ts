import { expect, test, type Route } from '@playwright/test'
import { videoFile } from './upload'

test('resume publication after a reload without sending confirmed files again', async ({
  page,
}) => {
  const pending = Promise.withResolvers<Route>()
  const sent: string[] = []
  await page.context().route('**/sign', async route => {
    const { name } = route.request().postDataJSON()
    sent.push(name)
    await route.continue()
  })
  await page.context().route('**/complete', route => pending.resolve(route), { times: 1 })
  await page.goto('/uploads')
  const clip = await videoFile(page)
  await page.locator('input[type=file]').setInputFiles(clip)
  await page.getByRole('button', { name: 'Upload 1 video', exact: true }).click()
  const publication = await pending.promise
  const path = new URL(publication.request().url()).pathname
  const metadata = publication.request().postDataJSON()
  expect(metadata.segments).toHaveLength(3)
  metadata.segments[2]++
  const incomplete = await publication.fetch({ postData: metadata })
  expect(incomplete.status()).toBe(409)
  const href = path.slice('/api/admin'.length, -'/complete'.length)
  expect((await page.request.get('/api/admin' + href)).status()).toBe(404)
  const bar = page.getByRole('progressbar')
  await expect(bar).toHaveAttribute('value', '99')
  const before = Number(await bar.getAttribute('value'))
  expect(before).toBeGreaterThan(0)
  expect(before).toBeLessThan(100)
  const link = page.getByRole('link', { name: 'View video' })
  await expect(link).toHaveCount(0)
  const beforeReload = [...sent]
  await page.getByRole('button', { name: 'Pause' }).click()
  await publication.abort()
  await page.reload()
  const select = page.getByRole('button', { name: 'Select original' })
  await expect(select).toBeVisible()
  await expect(bar).toHaveAttribute('value', String(before))
  const original = page.locator('li input[type=file]')
  const buffer = Buffer.from(clip.buffer)
  buffer[0] ^= 1
  await original.setInputFiles({ ...clip, buffer })
  await expect(page.getByRole('alert')).toContainText('original')
  await original.setInputFiles(clip)
  await expect(page.getByText('Ready', { exact: true })).toBeVisible({ timeout: 35000 })
  await expect(link).toHaveAttribute('href', href)
  await expect(bar).toHaveAttribute('value', '100')
  expect(sent).toEqual(beforeReload)
  await page.reload()
  await expect(select).toHaveCount(0)
})

test('retry a failed segment without publishing partial qualities or losing progress', async ({
  page,
}) => {
  const publications: number[][] = []
  let interrupt = true
  await page.context().route('**/complete', async route => {
    publications.push(route.request().postDataJSON().heights)
    await route.continue()
  })
  await page.context().route('**/sign', async route => {
    if (interrupt && route.request().postDataJSON().name === 'segment-2-2.m4s') {
      interrupt = false
      return route.fulfill({ status: 413, json: { error: 'Storage limit reached.' } })
    }
    await route.continue()
  })
  await page.goto('/uploads')
  const clip = await videoFile(page)
  const values = await page.evaluateHandle(() => {
    const samples: number[] = []
    const observer = new MutationObserver(records => {
      for (const { target } of records) {
        if (target instanceof HTMLProgressElement) {
          samples.push(target.value)
        }
      }
    })
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['value'],
      subtree: true,
    })
    return samples
  })
  await page.locator('input[type=file]').setInputFiles(clip)
  await page.getByRole('button', { name: 'Upload 1 video', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Storage limit reached', {
    timeout: 35000,
  })
  const link = page.getByRole('link', { name: 'View video' })
  await expect(link).toHaveCount(0)
  expect(publications).toHaveLength(0)
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText('Ready', { exact: true })).toBeVisible({ timeout: 35000 })
  await expect(link).toBeVisible()
  expect(publications).toEqual([[480, 720]])
  const samples = await values.jsonValue()
  expect(samples.at(-1)).toBe(100)
  expect(samples).toEqual([...samples].sort((a, b) => a - b))
})

test('rebuild a rejected publication checkpoint on retry', async ({ page }) => {
  let attempts = 0
  await page.context().route('**/complete', route => {
    attempts++
    if (attempts <= 2) {
      return route.fulfill({ status: 400, json: { error: 'Invalid stream metadata.' } })
    }
    return route.continue()
  })
  await page.goto('/uploads')
  await page.locator('input[type=file]').setInputFiles(await videoFile(page))
  await page.getByRole('button', { name: 'Upload 1 video', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Invalid stream metadata', {
    timeout: 35000,
  })
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText('Ready', { exact: true })).toBeVisible({ timeout: 35000 })
  expect(attempts).toBe(3)
})
