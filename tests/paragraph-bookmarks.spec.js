import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { captureParagraphBookmark, findBookmarkedParagraph } from '../src/paragraph-bookmarks.js'

const reader = '/read/letters-from-the-mist'
const marks = '/shelf?view=paragraphs'
const recent = '/shelf?view=history'
const add = (page) => page.getByRole('button', { name: '添加段落书签' })
const openMark = (page) => page.getByRole('link', { name: /^打开段落书签/ })

async function scrollIntoParagraph(page, index) {
  const paragraph = page.locator('.reader-text p').nth(index)
  await paragraph.evaluate((element) => {
    const readingLine = Math.min(210, innerHeight * 0.34)
    window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - readingLine + 12)
  })
  await expect(paragraph).toBeInViewport()
  return (await paragraph.innerText()).slice(0, 12)
}

function storedPositions(page) {
  return page.evaluate(() => [1, 2, 3].map((chapter) => localStorage.getItem(`juanjian.library.v3.positions.letters-from-the-mist.${chapter}`)))
}

test('R21–R22 · mark different passages and preserve continue-reading until scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto(`${reader}/1`)
  const first = await scrollIntoParagraph(page, 2)
  await add(page).press('Enter')
  await expect(page.getByRole('status')).toHaveText('已添加段落书签')
  await add(page).press('Enter')
  await expect(page.getByRole('status')).toHaveText('此段落已有书签')
  const second = await scrollIntoParagraph(page, 4)
  await add(page).click()
  await expect(page.getByRole('status')).toHaveText('已添加段落书签')

  await page.goto(`${reader}/3`)
  await scrollIntoParagraph(page, 2)
  await page.goto(recent)
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', `${reader}/3`)
  const before = await storedPositions(page)
  await page.getByRole('link', { name: /^段落书签/ }).click()
  await expect(openMark(page)).toHaveCount(2)
  await expect(page.getByText(second, { exact: false })).toBeVisible()
  const linkToFirst = page.locator('.shelf-row').filter({ hasText: first }).getByRole('link', { name: /^打开段落书签/ })
  const bookmarkURL = await linkToFirst.getAttribute('href')
  expect(bookmarkURL).toMatch(/^\/read\/letters-from-the-mist\/1\?bookmark=/)

  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([])
  await linkToFirst.click()
  const target = page.locator('.reader-text p').nth(2)
  await expect(target).toBeInViewport()
  await expect(target).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.setViewportSize({ width: 390, height: 760 })
  await page.getByRole('button', { name: '阅读设置' }).click()
  await page.getByRole('button', { name: '字号 24' }).click()
  await page.keyboard.press('Escape')
  await expect(target).toBeInViewport()
  await page.reload()
  await expect(target).toBeInViewport()
  await page.goto(recent)
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', `${reader}/3`)
  expect(await storedPositions(page)).toEqual(before)

  await page.goto(bookmarkURL)
  await expect(target).toBeInViewport()
  await page.evaluate(() => window.scrollBy(0, 150))
  await expect.poll(async () => (await storedPositions(page))[0]).not.toEqual(before[0])
  await page.goto(recent)
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', `${reader}/1`)
})

test('R23–R24 · delete across tabs and restore only paragraph bookmarks without duplicates', async ({ page, context, browser }) => {
  await page.goto(`${reader}/1`)
  await page.getByRole('button', { name: '收藏《雾海来信》' }).click()
  await scrollIntoParagraph(page, 2)
  await add(page).click()
  await page.goto(marks)
  const secondTab = await context.newPage()
  await secondTab.goto(marks)
  await expect(openMark(secondTab)).toHaveCount(1)

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '导出备份' }).click(),
  ])
  const buffer = await readFile(await download.path())
  const backup = JSON.parse(buffer)
  expect(backup.version).toBe(2)
  expect(Object.keys(backup.paragraphBookmarks)).toHaveLength(1)
  await page.getByRole('button', { name: /^移除段落书签/ }).click()
  await expect(page.getByRole('link', { name: /^段落书签/ })).toBeFocused()
  await expect(secondTab.getByRole('heading', { name: '还没有段落书签' })).toBeVisible()
  await secondTab.reload()
  await expect(openMark(secondTab)).toHaveCount(0)
  await page.getByRole('link', { name: /^我的收藏/ }).click()
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', `${reader}/1`)

  const destinationContext = await browser.newContext({ viewport: page.viewportSize() })
  try {
    const destination = await destinationContext.newPage()
    await destination.goto(marks)
    const input = destination.getByRole('region', { name: '书架备份' }).locator('input[type="file"]')
    const upload = { name: download.suggestedFilename(), mimeType: 'application/json', buffer }
    await input.setInputFiles(upload)
    const dialog = destination.getByRole('dialog', { name: '恢复书架备份' })
    const confirm = dialog.getByRole('button', { name: '确认恢复' })
    const paragraphOption = dialog.getByRole('checkbox', { name: '恢复段落书签' })
    const collectionOption = dialog.getByRole('checkbox', { name: '恢复收藏' })
    const progressOption = dialog.getByRole('checkbox', { name: '恢复章节进度' })
    await expect(paragraphOption).toBeChecked()
    await collectionOption.uncheck()
    await progressOption.uncheck()
    await expect(dialog.getByText('将恢复1 条段落书签。')).toBeVisible()
    await confirm.click()
    await expect(openMark(destination)).toHaveCount(1)
    await destination.reload()
    await input.setInputFiles(upload)
    await collectionOption.uncheck()
    await progressOption.uncheck()
    await expect(confirm).toBeDisabled()
    await dialog.getByRole('button', { name: '取消' }).click()
    await expect(destination.getByRole('link', { name: /^我的收藏/ })).toHaveText('我的收藏 0')
    await expect(destination.getByRole('link', { name: /^最近阅读/ })).toHaveText('最近阅读 0')
    await openMark(destination).click()
    await expect(destination.locator('.reader-text p').nth(2)).toBeInViewport()
    expect((await storedPositions(destination)).every((position) => position === null)).toBe(true)
  } finally {
    await destinationContext.close()
  }
})

test('R22 · locate moved text and fall back gracefully after a paragraph changes', async ({ page }) => {
  const chapter = { number: 1, paragraphs: ['开头', '原来的段落'] }
  const { id } = captureParagraphBookmark('letters-from-the-mist', chapter, 1)
  expect(findBookmarkedParagraph(id, 'letters-from-the-mist', { ...chapter, paragraphs: ['原来的段落', '新开头'] })).toBe(0)
  await page.goto(`${reader}/1?bookmark=${id}`)
  await expect(page.getByText('无法定位书签段落，已打开章首。')).toBeVisible()
  await expect(page.getByRole('heading', { name: '海雾起时' })).toBeInViewport()
  await page.goto(recent)
  await expect(page.getByRole('heading', { name: '还没有阅读记录' })).toBeVisible()
})
