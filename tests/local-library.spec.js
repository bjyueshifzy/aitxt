import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { strToU8, zipSync } from 'fflate'
import { getBook, lengthLabel } from '../src/data/catalog.js'

const importPanel = (page) => page.getByRole('region', { name: '本机导入' })
const fileChooser = (page) => importPanel(page).locator('input[type=file]')
const book = getBook('letters-from-the-mist')

test('R36–R37 · browse a curated collection and see book and chapter lengths', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/')
  await page.getByRole('link', { name: '浏览主题选集' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('离开之后')
  const cards = page.locator('.book-card')
  await expect(cards).toHaveCount(3)
  const selected = cards.filter({ has: page.getByRole('heading', { name: book.title }) })
  await expect(selected).toContainText(lengthLabel(book.characterCount))
  await expect(selected).toContainText('一封迟到三十年的信')
  await page.getByRole('button', { name: '悬疑', exact: true }).click()
  await expect(cards).toHaveCount(1)
  await page.getByRole('link', { name: '查看完整书库' }).click()
  await expect(cards).toHaveCount(6)
  await selected.getByRole('link').click()
  const directory = page.getByRole('region', { name: '章节目录' })
  await expect(directory.getByRole('link').first()).toContainText(lengthLabel(book.chapters[0].characterCount))
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('R38 · keep read-later separate from favorites and restore it from a backup', async ({ page, browser }) => {
  await page.goto(`/book/${book.id}`)
  await page.getByRole('button', { name: '加入待读', exact: true }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: '已加入待读' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: `收藏《${book.title}》` }).click()
  await page.goto('/shelf?view=later')
  await expect(page.getByRole('link', { name: /^待读/ })).toHaveText('待读 1')
  await page.getByRole('searchbox', { name: '搜索书架' }).fill('不存在')
  await expect(page.getByRole('heading', { name: '没有找到匹配作品' })).toBeVisible()
  await page.getByRole('button', { name: '清除书架筛选' }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '导出备份' }).click()])
  const buffer = await readFile(await download.path())
  const backup = JSON.parse(buffer.toString())
  expect(backup.readLater[book.id]).toEqual(expect.any(Number))
  await page.getByRole('button', { name: `从待读移除《${book.title}》` }).click()
  await expect(page.getByRole('heading', { name: '还没有待读作品' })).toBeVisible()
  await expect(page.getByRole('link', { name: /^我的收藏/ })).toHaveText('我的收藏 1')

  const destination = await browser.newContext()
  try {
    const restored = await destination.newPage()
    await restored.goto('/shelf?view=later')
    await restored.locator('.shelf-backup').filter({ has: restored.getByRole('heading', { name: '书架备份' }) }).locator('input[type=file]').setInputFiles({ name: download.suggestedFilename(), mimeType: 'application/json', buffer })
    const dialog = restored.getByRole('dialog', { name: '恢复书架备份' })
    await dialog.getByRole('checkbox', { name: '恢复收藏' }).uncheck()
    await dialog.getByRole('button', { name: '确认恢复' }).click()
    await expect(restored.getByRole('link', { name: /^待读/ })).toHaveText('待读 1')
    await expect(restored.getByRole('link', { name: /^我的收藏/ })).toHaveText('我的收藏 0')
  } finally {
    await destination.close()
  }
})

test('R39 · import and deduplicate TXT, read offline and remove the local entry', async ({ page, context }) => {
  const file = { name: '云间随笔.txt', mimeType: 'text/plain', buffer: Buffer.from('第一章 云下\n第一段私人文字。\n\n第二章 云上\n再看看天空。') }
  await page.goto('/shelf')
  await fileChooser(page).setInputFiles({ name: '无正文.txt', mimeType: 'text/plain', buffer: Buffer.from('  ') })
  await expect(importPanel(page).getByRole('alert')).toContainText('没有可阅读的文字章节')
  await fileChooser(page).setInputFiles(file)
  const entry = importPanel(page).getByRole('link', { name: '云间随笔' })
  await expect(entry).toHaveCount(1)
  await fileChooser(page).setInputFiles(file)
  await expect(importPanel(page).getByRole('status')).toContainText('已在本机书库')
  await expect(entry).toHaveCount(1)
  await page.reload()
  const bookUrl = await entry.getAttribute('href')
  await page.goto('/discover?q=云间随笔')
  await expect(page.getByRole('heading', { name: '没有找到相关作品' })).toBeVisible()
  await page.goto('/shelf')
  const offline = page.getByRole('region', { name: '离线阅读' })
  await offline.getByRole('button', { name: '下载离线版' }).click()
  await expect(offline.getByRole('button', { name: '移除离线版' })).toBeEnabled({ timeout: 15_000 })

  await context.setOffline(true)
  await page.goto(bookUrl)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('云间随笔')
  await page.getByRole('link', { name: /第二章 云上/ }).click()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('第二章 云上')
  await expect(page.locator('.reader-text')).toContainText('再看看天空。')
  await page.getByRole('button', { name: '搜索本书正文' }).click()
  const dialog = page.getByRole('dialog', { name: '搜索本书正文' })
  await dialog.getByRole('searchbox').fill('私人文字')
  await dialog.getByRole('searchbox').press('Enter')
  await dialog.getByRole('link').click()
  await expect(page.locator('.reader-text p').first()).toBeInViewport()
  await expect(page).toHaveURL(/\/read\/local\?passage=/)
  await page.goto('/shelf?view=history')
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', /chapter=2/)
  await importPanel(page).getByRole('button', { name: '移除本机作品《云间随笔》' }).click()
  await page.getByRole('button', { name: '确认移除作品' }).click()
  await expect(entry).toHaveCount(0)
})

test('R39 · read EPUB chapters in spine order and omit active markup', async ({ page }) => {
  const files = {
    'META-INF/container.xml': '<container><rootfiles><rootfile full-path="OPS/book.opf"/></rootfiles></container>',
    'OPS/book.opf': '<package xmlns:dc="http://purl.org/dc/elements/1.1/"><metadata><dc:title>海岸 EPUB</dc:title><dc:creator>船长</dc:creator></metadata><manifest><item id="a" href="A%20one.xhtml" media-type="application/xhtml+xml"/><item id="b" href="B.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="b"/><itemref idref="a"/></spine></package>',
    'OPS/A one.xhtml': '<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>靠岸</h1><p>抵达港口。</p></body></html>',
    'OPS/B.xhtml': '<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>出海</h1><script>window.importedScriptRan = 1;</script><p>启程前先听见了潮声。</p></body></html>',
  }
  const buffer = Buffer.from(zipSync(Object.fromEntries(Object.entries(files).map(([path, value]) => [path, strToU8(value)]))))
  await page.goto('/shelf')
  await fileChooser(page).setInputFiles({ name: '测试.epub', mimeType: 'application/epub+zip', buffer })
  await importPanel(page).getByRole('link', { name: '海岸 EPUB' }).click()
  await expect(page.locator('.book-intro-author')).toContainText('船长 著')
  await page.getByRole('link', { name: '开始阅读' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('出海')
  await expect(page.locator('.reader-text')).toHaveText('启程前先听见了潮声。')
  expect(await page.evaluate(() => window.importedScriptRan)).toBeUndefined()
  await page.getByRole('navigation', { name: '章节导航' }).getByRole('link', { name: '下一章' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('靠岸')
})
