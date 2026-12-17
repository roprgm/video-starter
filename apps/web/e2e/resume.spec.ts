import { expect, test } from '@playwright/test'
import { videoFile } from './upload'

test('resume the same upload after a reload without sending published layers again', async ({
  page,
}) => {
  const block = Promise.withResolvers<void>()
  const pending = Promise.withResolvers<void>()
  const sent: string[] = []
  await page.context().route('**/sign', async route => {
    const { name } = route.request().postDataJSON()
    sent.push(name)
    await route.continue()
  })
  await page.context().route('**/complete', async route => {
    if (route.request().postDataJSON().layer === 2) {
      pending.resolve()
      await block.promise
    }
    await route.continue()
  })
  await page.goto('/uploads')
  const clip = await videoFile(page)
  await page.locator('input[type=file]').setInputFiles(clip)
  await page.getByRole('button', { name: 'Upload 1 video', exact: true }).click()
  await pending.promise
  const bar = page.getByRole('progressbar')
  await expect(bar).toHaveAttribute('value', '99')
  const before = Number(await bar.getAttribute('value'))
  expect(before).toBeGreaterThan(0)
  expect(before).toBeLessThan(100)
  const link = page.getByRole('link', { name: 'View video' })
  const href = await link.getAttribute('href')
  await page.getByRole('button', { name: 'Pause' }).click()
  block.resolve()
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
  await expect(link).toHaveAttribute('href', href!)
  await expect(bar).toHaveAttribute('value', '100')
  expect(sent.filter(name => name === 'master-1.m3u8')).toHaveLength(1)
  expect(sent.filter(name => name === 'init-2.m4s')).toHaveLength(1)
  await page.reload()
  await expect(select).toHaveCount(0)
})

test('retry an interrupted quality without losing progress or the first rendition', async ({
  page,
}) => {
  const layers: number[] = []
  let interrupt = true
  await page.context().route('**/complete', async route => {
    layers.push(route.request().postDataJSON().layer)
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
  const first = await link.getAttribute('href')
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText('Ready', { exact: true })).toBeVisible({ timeout: 35000 })
  await expect(link).toHaveAttribute('href', first!)
  expect(layers).toEqual([1, 2])
  const samples = await values.jsonValue()
  expect(samples.at(-1)).toBe(100)
  expect(samples).toEqual([...samples].sort((a, b) => a - b))
})
