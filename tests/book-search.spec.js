import { expect, test } from '@playwright/test'
import { searchBookText } from '../src/book-search.js'
import { getBook } from '../src/data/catalog.js'
import { findAnchoredParagraph } from '../src/paragraph-anchor.js'

const book = getBook('letters-from-the-mist')
const searchButton = (page) => page.getByRole('button', { name: '搜索本书正文' })
const searchDialog = (page) => page.getByRole('dialog', { name: '搜索本书正文' })
const prefix = 'juanjian.library.v3.positions.'

function readingRecords(page) {
  return page.evaluate((key) => Object.fromEntries(Object.entries(localStorage).filter(([name]) => name.startsWith(key))), prefix)
}

test('R34 · search the displayed book for literal text and show highlighted snippets by chapter', async ({ page }) => {
  const mock = { id: book.id, chapters: [{ number: 1, paragraphs: ['灯[A😀]亮', '灯[A😀]亮'] }] }
  const repeated = searchBookText(mock, '[a😀]')
  expect(repeated.map((result) => result.match)).toEqual(['[A😀]', '[A😀]'])
  expect(repeated.map((result) => findAnchoredParagraph(result.id, mock.id, mock.chapters[0]))).toEqual([0, 1])

  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto(`/book/${book.id}`)
  await searchButton(page).press('Enter')
  const dialog = searchDialog(page)
  const input = dialog.getByRole('searchbox', { name: '正文关键词' })
  await expect(input).toBeFocused()
  await input.fill('   灯塔   ')
  await input.press('Enter')
  const links = dialog.getByRole('list', { name: '正文搜索结果' }).getByRole('link')
  await expect(links).toHaveCount(searchBookText(book, '灯塔').length)
  await expect(links.first()).toContainText(`第 1 章 · ${book.chapters[0].title}`)
  await expect(links.first().locator('mark')).toHaveText('灯塔')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  await input.fill('在其他作品也无法匹配的关键词')
  await input.press('Enter')
  await expect(dialog.getByRole('status')).toHaveText('没有找到匹配段落。')
  await expect(links).toHaveCount(0)
  await input.press('Escape')
  await expect(dialog).not.toBeVisible()
  await expect(searchButton(page)).toBeFocused()
})

test('R35 · a search jump preserves both the target chapter and the latest reading until scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  const chapter = book.chapters[1]
  const paragraphIndex = 3
  const query = Array.from(chapter.paragraphs[paragraphIndex]).slice(1, 9).join('')
  await page.goto(`/read/${book.id}/3`)
  await expect.poll(async () => (await readingRecords(page))[`${prefix}${book.id}.3`]).toBeDefined()
  const before = await readingRecords(page)

  await searchButton(page).click()
  const dialog = searchDialog(page)
  await dialog.getByRole('searchbox').fill(query)
  await dialog.getByRole('button', { name: '搜索', exact: true }).click()
  const match = dialog.getByRole('link', { name: new RegExp(chapter.title) })
  const resultURL = await match.getAttribute('href')
  await match.press('Enter')
  const target = page.locator('.reader-text p').nth(paragraphIndex)
  await expect(target).toBeFocused()
  await expect(target).toBeInViewport()
  await page.setViewportSize({ width: 390, height: 760 })
  await page.getByRole('button', { name: '阅读设置' }).click()
  await page.getByRole('button', { name: '字号 24' }).click()
  await page.keyboard.press('Escape')
  await expect(target).toBeInViewport()
  await searchButton(page).click()
  await expect(searchDialog(page).getByRole('searchbox')).toHaveValue(query)
  await searchDialog(page).getByRole('link').press('Enter')
  await expect(target).toBeFocused()
  await page.reload()
  await expect(target).toBeInViewport()
  await page.goto('/shelf?view=history')
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', `/read/${book.id}/3`)
  expect(await readingRecords(page)).toEqual(before)

  await page.goto(resultURL)
  await expect(target).toBeFocused()
  await page.keyboard.press('PageDown')
  await expect.poll(async () => (await readingRecords(page))[`${prefix}${book.id}.2`]).toBeDefined()
  await page.goto('/shelf?view=history')
  await expect(page.getByRole('link', { name: /继续阅读|读下一章/ })).toBeVisible()
  expect((await readingRecords(page))[`${prefix}${book.id}.3`]).toBe(before[`${prefix}${book.id}.3`])
})

test('R35 · invalid result opens chapter start without adding reading history', async ({ page }) => {
  await page.goto(`/read/${book.id}/1?passage=${book.id}.1.0000000000000000.0`)
  await expect(page.getByText('这段正文已变更，已打开章首。')).toBeVisible()
  await expect(page.getByRole('heading', { name: book.chapters[0].title })).toBeInViewport()
  await page.goto('/shelf?view=history')
  await expect(page.getByRole('heading', { name: '还没有阅读记录' })).toBeVisible()
})
