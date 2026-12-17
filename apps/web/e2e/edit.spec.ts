import { expect, test, type Page, type Route } from '@playwright/test'
import { uploadPublicVideo } from './upload'

async function openEditor(page: Page, title = 'Shared clip') {
  await page.goto('/')
  await page.getByRole('button', { name: `Actions for ${title}` }).click()
  await page.getByRole('menuitem', { name: 'Edit details' }).click()
  const editor = page.getByRole('dialog', { name: 'Edit video' })
  await expect(editor.getByLabel('Title')).toHaveValue(title)
  return editor
}

test('a stale title edit cannot make a video public again or revert its description', async ({
  page,
  request,
}) => {
  const id = await uploadPublicVideo(page, 'Shared clip.mp4')
  const newTitle = `Winter waves ${id}`
  const publicPage = await request.get(`/watch/${id}`)
  expect(publicPage.status()).toBe(200)
  expect(await publicPage.text()).toContain('<title>Shared clip</title>')

  const first = await openEditor(page)
  const second = await openEditor(await page.context().newPage())

  await second.getByLabel('Title').fill('   ')
  await second.getByRole('button', { name: 'Save changes' }).click()
  await expect(second.getByLabel('Title')).toHaveAccessibleDescription(/Enter a title/)

  await first.getByLabel('Description').fill('For our team only')
  await first.getByRole('combobox', { name: 'Visibility' }).click()
  await page.getByRole('option', { name: 'Private', exact: true }).click()
  await page.route('**/api/admin/videos', route => route.fulfill({ status: 503 }), {
    times: 1,
  })
  await first.getByRole('button', { name: 'Save changes' }).click()
  await expect(first).toHaveCount(0)
  await expect(page.getByRole('alert')).toContainText('503')

  await second.getByLabel('Title').fill(newTitle)
  await second.getByRole('button', { name: 'Save changes' }).click()
  await expect(second.getByRole('alert')).toContainText('changed')
  await expect(second.getByLabel('Title')).toHaveValue(newTitle)
  expect((await request.get(`/api/videos/${id}`)).status()).toBe(403)

  const privatePage = await request.get(`/watch/${id}`)
  expect(privatePage.status()).toBe(403)
  expect(await privatePage.text()).not.toContain('For our team only')

  await second.getByRole('button', { name: 'Reload latest' }).click()
  await expect(second.getByLabel('Title')).toHaveValue('Shared clip')
  await expect(second.getByLabel('Description')).toHaveValue('For our team only')
  await expect(second.getByRole('combobox', { name: 'Visibility' })).toHaveText('Private')
  await second.getByLabel('Title').fill(newTitle)
  await second.getByRole('button', { name: 'Save changes' }).click()
  await expect(second).toHaveCount(0)
  const saved = await request.get(`/api/admin/videos/${id}`)
  expect(await saved.json()).toMatchObject({
    title: newTitle,
    description: 'For our team only',
    visibility: 'private',
  })

  await page.getByRole('link', { name: 'Library', exact: true }).click()
  await expect(page.getByRole('link', { name: `Play ${newTitle}` })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('a late retry cannot roll back a newer library visit', async ({ page }) => {
  const id = await uploadPublicVideo(page, 'Morning.mp4')
  const latest = `Evening ${id}`
  const editor = await openEditor(page, 'Morning')
  await page.route('**/api/admin/videos', route => route.fulfill({ status: 503 }), {
    times: 1,
  })
  await editor.getByLabel('Title').fill('Afternoon')
  await editor.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('alert')).toContainText('503')

  const pending = Promise.withResolvers<Route>()
  await page.route('**/api/admin/videos', route => pending.resolve(route), { times: 1 })
  const retryButton = page.getByRole('button', { name: 'Try again' })
  await retryButton.click()
  const retry = await pending.promise
  await expect(retryButton).toBeFocused()
  await expect(retryButton).toHaveAttribute('aria-busy', 'true')
  const response = await retry.fetch()

  const other = await openEditor(await page.context().newPage(), 'Afternoon')
  await other.getByLabel('Title').fill(latest)
  await other.getByRole('button', { name: 'Save changes' }).click()
  await expect(other).toHaveCount(0)
  await page.getByRole('link', { name: 'Library', exact: true }).click()
  const updated = page.getByRole('link', { name: `Play ${latest}` })
  await expect(updated).toBeVisible()

  await retry.fulfill({ response })
  await expect(updated).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('keyboard shortcuts stay inside video dialogs and preserve the draft', async ({
  page,
}) => {
  const title = crypto.randomUUID()
  await uploadPublicVideo(page, `${title}.mp4`)
  const editor = await openEditor(page, title)
  const input = editor.getByLabel('Title')
  await input.fill('Unsaved draft')
  const visibility = editor.getByRole('combobox', { name: 'Visibility' })
  await visibility.click()
  await page.keyboard.press('Escape')
  await expect(visibility).toBeFocused()
  await visibility.press('Enter')
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(visibility).toBeFocused()
  await expect(input).toHaveValue('Unsaved draft')
  await page.keyboard.press('Escape')

  const actions = page.getByRole('button', { name: `Actions for ${title}` })
  await expect(actions).toBeFocused()
  await actions.click()
  await page.getByRole('menuitem', { name: 'Delete video' }).click()
  const confirmation = page.getByRole('alertdialog')
  const cancel = confirmation.getByRole('button', { name: 'Cancel' })
  await expect(cancel).toBeFocused()
  await page.keyboard.press('/')
  await expect(cancel).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(actions).toBeFocused()
  await page.keyboard.press('/')
  await expect(page.getByLabel('Search videos')).toBeFocused()
})

test('replace a thumbnail and restore the automatic poster', async ({ page, request }) => {
  const title = 'Custom cover'
  const id = await uploadPublicVideo(page, title + '.mp4')
  const editor = await openEditor(page, title)
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1600
    canvas.height = 900
    canvas.getContext('2d')!.fillRect(0, 0, 1600, 900)
    return canvas.toDataURL().split(',')[1]
  })
  const chooser = page.waitForEvent('filechooser')
  await editor.getByRole('button', { name: 'Choose thumbnail' }).click()
  await (
    await chooser
  ).setFiles({ name: 'custom.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await expect(editor.getByRole('img')).toHaveAttribute('src', /^blob:/)
  await editor.getByRole('button', { name: 'Save changes' }).click()
  await expect(editor).toHaveCount(0)
  const image = page.getByRole('link', { name: 'Play ' + title }).locator('img')
  await expect(image).toHaveAttribute('src', /cover-.*\.jpg$/)
  const src = (await image.getAttribute('src'))!.replace('/admin/', '/')
  const cover = await request.get(src)
  expect(cover.headers()['content-type']).toBe('image/jpeg')
  expect(cover.headers()['cache-control']).toBe('private, max-age=300, immutable')
  expect(cover.headers().vary).toContain('Cookie')
  expect(cover.headers().vary).toContain('Authorization')
  const sheet = await request.get(`/api/videos/${id}/sheet-0.jpg`)
  expect(sheet.status()).toBe(200)
  expect(sheet.headers()['cache-control']).toContain('no-store')
  await page.goto('/watch/' + id)
  await expect(page.locator('.media-poster img')).toHaveAttribute('src', src)
  const reset = await openEditor(page, title)
  await reset.getByRole('button', { name: 'Use automatic' }).click()
  await reset.getByRole('button', { name: 'Save changes' }).click()
  await expect(image).toHaveAttribute('src', /poster.jpg$/)
  const removed = await request.get(src)
  expect(removed.status()).toBe(404)
  expect(removed.headers()['cache-control']).toContain('no-store')
  await image.evaluate((img: HTMLImageElement) => img.decode())
  await page.reload()
  await image.evaluate((img: HTMLImageElement) => img.decode())
  const transferred = await image.evaluate((img: HTMLImageElement) => {
    const [entry] = performance.getEntriesByName(img.src) as PerformanceResourceTiming[]
    return entry.transferSize
  })
  expect(transferred).toBe(0)
})
