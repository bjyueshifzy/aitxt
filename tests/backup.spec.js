import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const mist = 'letters-from-the-mist'
const river = 'south-of-the-river'
const orbit = 'the-last-orbit'
const chapter = (id, number) => `/read/${id}/${number}`
const backupDialog = (page) => page.getByRole('dialog', { name: '恢复书架备份' })
const backupStatus = (page) => page.getByRole('region', { name: '书架备份' }).getByRole('status')
const backupInput = (page) => page.getByRole('region', { name: '书架备份' }).locator('input[type="file"]')

function backupFile(data = {}) {
  return {
    name: '卷间书架测试.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      format: 'juanjian-library',
      version: 1,
      bookmarks: {},
      positions: {},
      preferences: { fontSize: 24, theme: 'night', lineSpacing: 'wide' },
      ...data,
    })),
  }
}

async function chooseFile(page, file) {
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: '恢复备份', exact: true }).click(),
  ])
  await chooser.setFiles(file)
}

test('R10 · export a real backup and restore reading data in a fresh browser context', async ({ page, browser }) => {
  await page.goto(`/book/${mist}`)
  await page.getByRole('button', { name: '收藏《雾海来信》' }).click()
  await page.goto(chapter(mist, 2))
  await page.getByRole('button', { name: '阅读设置' }).click()
  await page.getByRole('button', { name: '夜读', exact: true }).click()
  await page.getByRole('button', { name: '字号 24', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight / 2))
  await expect.poll(() => page.evaluate((id) => JSON.parse(localStorage.getItem(`juanjian.library.v3.positions.${id}.2`)).value.percent, mist)).toBeGreaterThan(30)
  await page.goto('/shelf')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '导出备份' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^卷间书架-\d{4}-\d{2}-\d{2}\.json$/)
  const target = await browser.newContext({ viewport: page.viewportSize() })

  try {
    const destination = await target.newPage()
    await destination.goto(new URL('/shelf', page.url()).href)
    await expect(destination.getByRole('heading', { name: '书架还是空的' })).toBeVisible()
    await chooseFile(destination, {
      name: download.suggestedFilename(),
      mimeType: 'application/json',
      buffer: await readFile(await download.path()),
    })
    const dialog = backupDialog(destination)
    await expect(dialog.getByText('将恢复1 部收藏、1 章进度、阅读设置。')).toBeVisible()
    await dialog.getByRole('button', { name: '确认恢复' }).click()
    await expect(backupStatus(destination)).toHaveText('已恢复1 部收藏、1 章进度、阅读设置。')
    await destination.reload()
    const resume = destination.getByRole('link', { name: '继续阅读' })
    await expect(resume).toHaveAttribute('href', chapter(mist, 2))
    await resume.click()
    await expect(destination.locator('.reader')).toHaveClass(/theme-night/)
    await expect(destination.locator('.reader-text')).toHaveCSS('font-size', '24px')
    await expect.poll(() => destination.evaluate(() => scrollY)).toBeGreaterThan(100)
  } finally {
    await target.close()
  }
})

test('R10 · show a keyboard-accessible preview and keep newer progress when merging', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/shelf')
  await page.evaluate((mist) => localStorage.setItem('juanjian.library.v1', JSON.stringify({
    bookmarks: { [mist]: 300 },
    history: { [mist]: { chapter: 1, updatedAt: 300, paragraph: 3, offset: 0.5, percent: 50 } },
  })), mist)
  await page.reload()
  const file = backupFile({
    bookmarks: { [river]: 100, 'retired-book': 100 },
    positions: { [mist]: {
      1: { chapter: 1, paragraph: 1, offset: 0.5, percent: 10, updatedAt: 100 },
      2: { chapter: 2, paragraph: 2, offset: 0.5, percent: 30, updatedAt: 200 },
    } },
  })
  await chooseFile(page, file)
  const dialog = backupDialog(page)
  await expect(dialog.getByRole('button', { name: '取消' })).toBeFocused()
  await expect(dialog.getByText(/已跳过 1 条/)).toBeVisible()
  await expect(dialog.getByText('将恢复1 部收藏、1 章进度、阅读设置。')).toBeVisible()
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)

  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([])

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('button', { name: '恢复备份', exact: true })).toBeFocused()
  await expect(page.locator('.shelf-row')).toHaveCount(1)
  await backupInput(page).setInputFiles(file)
  await dialog.getByRole('button', { name: '确认恢复' }).click()
  await expect(page.locator('.shelf-row')).toHaveCount(2)
  await page.goto(`/book/${mist}`)
  await expect(page.getByRole('link', { name: /海雾起时.*读到 50%/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /没有落款的人.*读到 30%/ })).toBeVisible()
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', chapter(mist, 1))

  await page.goto('/shelf')
  await page.getByRole('button', { name: '取消收藏《江南慢》' }).click()
  await page.reload()
  await expect(page.getByRole('link', { name: '江南慢', exact: true })).toHaveCount(0)
})

test('R16 · keep the device reading settings when restoring books and progress', async ({ page }) => {
  await page.goto(chapter(mist, 1))
  await page.getByRole('button', { name: '阅读设置' }).click()
  await page.getByRole('button', { name: '暖纸', exact: true }).click()
  await page.getByRole('button', { name: '字号 22', exact: true }).click()
  await page.getByRole('button', { name: '紧凑', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.goto('/shelf')

  const file = backupFile({
    bookmarks: { [river]: 100 },
    positions: { [river]: { 2: { chapter: 2, paragraph: 2, offset: 0.5, percent: 30, updatedAt: 200 } } },
  })
  const input = backupInput(page)
  await input.setInputFiles(file)
  const dialog = backupDialog(page)
  const option = dialog.getByRole('checkbox', { name: /使用备份中的阅读设置/ })
  const confirm = dialog.getByRole('button', { name: '确认恢复' })
  await expect(option).toBeChecked()
  await option.focus()
  await page.keyboard.press('Space')
  await expect(option).not.toBeChecked()
  await expect(dialog.getByText('将恢复1 部收藏、1 章进度。')).toBeVisible()
  await confirm.click()
  await expect(backupStatus(page)).toHaveText('已恢复1 部收藏、1 章进度。')

  await page.reload()
  const resume = page.getByRole('link', { name: '继续阅读' })
  await expect(resume).toHaveAttribute('href', chapter(river, 2))
  await resume.click()
  await expect(page.locator('.reader')).toHaveClass(/theme-sepia/)
  const readerText = page.locator('.reader-text')
  await expect(readerText).toHaveCSS('font-size', '22px')
  await expect.poll(() => readerText.evaluate((element) => Number.parseFloat(getComputedStyle(element).lineHeight))).toBeCloseTo(36.3, 3)

  await page.goto('/shelf')
  await input.setInputFiles(file)
  await expect(option).toBeChecked()
  await expect(dialog.getByText('将恢复阅读设置。')).toBeVisible()
  await option.uncheck()
  await expect(confirm).toBeDisabled()
  await expect(dialog.getByText('这个备份无需合入新记录。')).toBeVisible()
})

test('R18 · restore only the selected library categories', async ({ page }) => {
  await page.goto('/shelf')
  const input = backupInput(page)
  const dialog = backupDialog(page)
  const bookmarks = dialog.getByRole('checkbox', { name: '恢复收藏' })
  const positions = dialog.getByRole('checkbox', { name: '恢复章节进度' })
  const settings = dialog.getByRole('checkbox', { name: /使用备份中的阅读设置/ })
  const confirm = dialog.getByRole('button', { name: '确认恢复' })
  const progress = { [mist]: { 2: { chapter: 2, paragraph: 2, offset: 0.5, percent: 30, updatedAt: 200 } } }

  await input.setInputFiles(backupFile({ bookmarks: { [river]: 100 }, positions: progress }))
  await positions.uncheck()
  await settings.uncheck()
  await bookmarks.uncheck()
  await expect(confirm).toBeDisabled()
  await expect(dialog.getByText('这个备份无需合入新记录。')).toBeVisible()
  await bookmarks.focus()
  await page.keyboard.press('Space')
  await expect(dialog.getByText('将恢复1 部收藏。')).toBeVisible()
  await confirm.click()
  await expect(backupStatus(page)).toHaveText('已恢复1 部收藏。')
  await expect(page.getByRole('link', { name: '江南慢', exact: true })).toBeVisible()
  await page.getByRole('link', { name: /最近阅读/ }).click()
  await expect(page.getByRole('heading', { name: '还没有阅读记录' })).toBeVisible()

  await input.setInputFiles(backupFile({ bookmarks: { [orbit]: 300 }, positions: progress }))
  await expect(bookmarks).toBeChecked()
  await expect(positions).toBeChecked()
  await expect(settings).toBeChecked()
  await bookmarks.uncheck()
  await settings.uncheck()
  await expect(dialog.getByText('将恢复1 章进度。')).toBeVisible()
  await confirm.click()
  await expect(backupStatus(page)).toHaveText('已恢复1 章进度。')
  await page.reload()
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', chapter(mist, 2))
  await page.getByRole('link', { name: /^我的收藏/ }).click()
  await expect(page.locator('.shelf-row')).toHaveCount(1)
  await expect(page.getByRole('link', { name: '江南慢', exact: true })).toBeVisible()
})

test('R10 · invalid files and a rejected storage write leave the library intact', async ({ page }) => {
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (window.rejectBackup && key.startsWith('juanjian.library.v3.batch.')) throw new DOMException('No space', 'QuotaExceededError')
      setItem.call(this, key, value)
    }
  })
  await page.goto(`/book/${mist}`)
  await page.getByRole('button', { name: '收藏《雾海来信》' }).click()
  await page.goto('/shelf')

  const input = backupInput(page)
  await input.setInputFiles({ name: '损坏.json', mimeType: 'application/json', buffer: Buffer.from('{') })
  await expect(backupStatus(page)).toContainText('备份内容不完整或已损坏')
  await expect(backupDialog(page)).toBeHidden()
  await input.setInputFiles(backupFile({ version: 200 }))
  await expect(backupStatus(page)).toContainText('此备份格式版本暂不受支持')
  await input.setInputFiles({ name: '超大.json', mimeType: 'application/json', buffer: Buffer.alloc(256 * 1024 + 1) })
  await expect(backupStatus(page)).toContainText('备份文件超过 256 KiB')

  const file = backupFile({ bookmarks: { [river]: 100, [orbit]: 150 } })
  await input.setInputFiles(file)
  const dialog = backupDialog(page)
  await page.evaluate(() => { window.rejectBackup = true })
  await dialog.getByRole('button', { name: '确认恢复' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('浏览器无法写入备份。当前书架数据已保留。')
  await expect(page.locator('.shelf-row')).toHaveCount(1)
  await page.reload()
  await expect(page.locator('.shelf-row')).toHaveCount(1)
  await expect(page.getByRole('link', { name: '雾海来信', exact: true })).toBeVisible()
  await input.setInputFiles(file)
  await dialog.getByRole('button', { name: '确认恢复' }).click()
  await expect(page.locator('.shelf-row')).toHaveCount(3)
})

test('R10 · concurrent restores retain the records from both backup files', async ({ page, context }) => {
  const second = await context.newPage()
  await page.goto('/shelf')
  await second.goto('/shelf')
  await chooseFile(page, backupFile({ bookmarks: { [mist]: 100 } }))
  await chooseFile(second, backupFile({ bookmarks: { [river]: 200 } }))

  await Promise.all([page, second].map((tab) => backupDialog(tab).getByRole('button', { name: '确认恢复' }).click()))
  for (const tab of [page, second]) {
    await expect(tab.locator('.shelf-row')).toHaveCount(2)
    await expect(tab.getByRole('link', { name: '雾海来信', exact: true })).toBeVisible()
    await expect(tab.getByRole('link', { name: '江南慢', exact: true })).toBeVisible()
  }
  await page.reload()
  await expect(page.locator('.shelf-row')).toHaveCount(2)
})
