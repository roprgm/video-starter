import { expect, test, type Page, type Route } from '@playwright/test'
import { uploadPublicVideo } from './upload'

async function openEditor(page: Page, title = 'Shared clip') {
  await page.goto('/')
  await page.getByRole('button', { name: `Actions for ${title}` }).click()
  await page.getByRole('button', { name: 'Edit details' }).click()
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
  await first.getByLabel('Change visibility, Public').click()
  await first.getByRole('button', { name: 'Private', exact: true }).click()
  await page.route('**/api/admin/videos', route => route.fulfill({ status: 503 }), { times: 1 })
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
  await expect(second.getByLabel('Change visibility, Private')).toBeVisible()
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

test('a late navigation cannot roll back a successful retry', async ({ page }) => {
  const id = await uploadPublicVideo(page, 'Morning.mp4')
  const latest = `Evening ${id}`
  const editor = await openEditor(page, 'Morning')
  await page.route('**/api/admin/videos', route => route.fulfill({ status: 503 }), { times: 1 })
  await editor.getByLabel('Title').fill('Afternoon')
  await editor.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('alert')).toContainText('503')

  const pending = Promise.withResolvers<Route>()
  await page.route(/\.data(\?|$)/, route => pending.resolve(route), { times: 1 })
  await page.getByRole('link', { name: 'Library', exact: true }).click()
  const navigation = await pending.promise
  const response = await navigation.fetch()

  const other = await openEditor(await page.context().newPage(), 'Afternoon')
  await other.getByLabel('Title').fill(latest)
  await other.getByRole('button', { name: 'Save changes' }).click()
  await expect(other).toHaveCount(0)
  await page.getByRole('button', { name: 'Try again' }).click()
  const updated = page.getByRole('link', { name: `Play ${latest}` })
  await expect(updated).toBeVisible()

  const committed = page.waitForEvent('framenavigated')
  await navigation.fulfill({ response })
  await committed
  await expect(updated).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})
