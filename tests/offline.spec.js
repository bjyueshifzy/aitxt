import { expect, test } from '@playwright/test'

const book = '/book/letters-from-the-mist'
const chapter = '/read/letters-from-the-mist/1'

test('R11 · save the library, open deep links offline, and remove the edition without losing data', async ({ page, context }) => {
  await page.goto('/shelf')
  const offlinePanel = page.getByRole('region', { name: '离线阅读' })
  const download = offlinePanel.getByRole('button', { name: '下载离线版' })
  const remove = offlinePanel.getByRole('button', { name: '移除离线版' })
  await expect(download).toBeEnabled()
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0)
  await download.click()
  await expect(remove).toBeEnabled({ timeout: 15_000 })

  await context.setOffline(true)
  const online = await page.evaluate(() => fetch('/index.html?network-check').then(() => true, () => false))
  expect(online).toBe(false)
  await page.goto(book)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('雾海来信')
  await expect.poll(() => page.locator('.book-overview img').evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)
  await page.getByRole('button', { name: '收藏《雾海来信》' }).click()
  await page.getByRole('link', { name: '开始阅读' }).click()
  await expect(page).toHaveURL(chapter)
  await expect(page.locator('.reader-text p').first()).toBeVisible()
  await page.getByRole('button', { name: '添加段落书签' }).click()
  await expect(page.getByRole('status').getByText('已添加段落书签')).toBeVisible()
  await page.getByRole('navigation', { name: '章节导航' }).getByRole('link', { name: '下一章' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('没有落款的人')
  await page.goto('/shelf')
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', '/read/letters-from-the-mist/2')
  await page.getByRole('link', { name: /^段落书签/ }).click()
  await page.getByRole('link', { name: /^打开段落书签/ }).click()
  await expect(page).toHaveURL(/\/read\/letters-from-the-mist\/1\?bookmark=/)
  await expect(page.locator('.reader-text p').first()).toBeInViewport()
  await page.goto('/shelf')
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', '/read/letters-from-the-mist/2')
  await expect(remove).toBeEnabled()

  await context.setOffline(false)
  await remove.click()
  await expect(download).toBeEnabled()
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter((key) => key.startsWith('juanjian.offline.')))).toEqual([])
  await download.click()
  await expect(remove).toBeEnabled({ timeout: 15_000 })
  await page.reload()
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', '/read/letters-from-the-mist/2')
  await expect(remove).toBeEnabled()
})

test('R11 · report an interrupted first download and allow a retry', async ({ page }) => {
  await page.addInitScript(() => {
    const registration = navigator.serviceWorker
    const register = registration.register.bind(registration)
    let failNext = true
    registration.register = (...args) => {
      if (!failNext) return register(...args)
      failNext = false
      return Promise.reject(new DOMException('Simulated network interruption', 'NetworkError'))
    }
  })
  await page.goto('/shelf')
  const panel = page.getByRole('region', { name: '离线阅读' })
  const download = panel.getByRole('button', { name: '下载离线版' })
  await expect(download).toBeEnabled()
  await download.click()
  await expect(panel.getByRole('status')).toHaveText('暂时无法下载离线内容。请联网后重试。')
  await download.click()
  await expect(panel.getByRole('button', { name: '移除离线版' })).toBeEnabled({ timeout: 15_000 })
})

test('R17 · sync offline readiness between open shelf tabs', async ({ page, context }) => {
  const second = await context.newPage()
  await page.goto('/shelf')
  await second.goto('/shelf')
  const firstPanel = page.getByRole('region', { name: '离线阅读' })
  const secondPanel = second.getByRole('region', { name: '离线阅读' })
  const download = (panel) => panel.getByRole('button', { name: '下载离线版' })
  const remove = (panel) => panel.getByRole('button', { name: '移除离线版' })
  await expect(download(secondPanel)).toBeEnabled()

  await download(firstPanel).click()
  await expect(remove(firstPanel)).toBeEnabled({ timeout: 15_000 })
  await expect(remove(secondPanel)).toBeEnabled()

  await remove(secondPanel).click()
  await expect(download(secondPanel)).toBeEnabled()
  await expect(download(firstPanel)).toBeEnabled()
  await expect(firstPanel.getByRole('status')).toBeEmpty()
})
