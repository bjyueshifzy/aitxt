import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { books } from '../src/data/catalog.js'

test('R25 · enter site management and find the published work on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/')
  const entry = page.getByRole('navigation', { name: '页脚导航' }).getByRole('link', { name: '站点管理' })
  await entry.press('Enter')
  await expect(page).toHaveURL('/admin')
  await expect(page.getByRole('heading', { name: '已发布作品' })).toBeVisible()
  await expect(page.getByRole('main')).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const table = page.getByRole('table', { name: '作品目录' })
  await expect(table.getByRole('row')).toHaveCount(books.length + 1)
  await expect(page.locator('.admin-totals dd')).toHaveText([
    String(books.length),
    String(books.reduce((total, book) => total + book.chapters.length, 0)),
  ])
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([])

  const search = page.getByRole('searchbox', { name: '搜索书名、作者或作品标识' })
  const work = books[0]
  for (const query of [work.title, work.author, work.id.toUpperCase()]) {
    await search.fill(query)
    await expect(page.getByRole('status')).toHaveText('找到 1 部作品')
    await expect(table.getByRole('link', { name: work.title })).toBeVisible()
  }
  await search.fill('无匹配的作品标识')
  await expect(page.getByText('没有匹配的作品。可以清除筛选查看全部。')).toBeVisible()
  await page.getByRole('button', { name: '清除作品筛选' }).press('Enter')
  await expect(search).toBeFocused()
  await expect(table.getByRole('row')).toHaveCount(books.length + 1)
  await table.getByRole('link', { name: work.title }).click()
  await expect(page.getByRole('heading', { name: work.title, level: 1 })).toBeVisible()
})

test('R25 · refresh a management deep link with reader storage blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error('Storage unavailable') }
  })
  await page.goto('/admin/')
  await expect(page.getByRole('table', { name: '作品目录' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('table', { name: '作品目录' })).toBeVisible()
  await expect(page.getByText(/浏览器暂时无法保存数据/)).toHaveCount(0)
  await page.getByRole('link', { name: '返回阅读站' }).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByText(/浏览器暂时无法保存数据/)).toBeVisible()
})
