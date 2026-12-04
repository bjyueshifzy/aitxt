import { spawnSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { books } from '../src/data/catalog.js'

const work = books[0]
const chapter = work.chapters[0]
const workPath = `/admin/works/${work.id}`
const draftPath = (number) => `${workPath}/chapters/${number}/draft`
const titleInput = (page) => page.getByRole('textbox', { name: '章标题' })
const bodyInput = (page) => page.getByRole('textbox', { name: '章节正文' })
const save = (page) => page.getByRole('button', { name: '保存本地草稿' })
const downloadRevision = (page) => page.getByRole('button', { name: '下载章节修订' })
const draftKey = `juanjian.admin.drafts.v1.${work.id}.${chapter.number}`

async function saveRevisionFile(page, path) {
  const [download] = await Promise.all([page.waitForEvent('download'), downloadRevision(page).press('Enter')])
  expect(download.suggestedFilename()).toBe(`卷间修订-${work.id}-${chapter.number}.json`)
  await download.saveAs(path)
}

function reviewRevision(path) {
  return spawnSync(process.execPath, ['build/review-chapter-revision.js', path], { encoding: 'utf8' })
}

test('R31 · validate, preview and reopen a local draft while the published chapter stays intact', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto(workPath)
  await page.getByRole('link', { name: `编辑草稿「${chapter.title}」` }).press('Enter')
  await expect(page).toHaveURL(draftPath(chapter.number))
  await expect(page.getByRole('main')).toBeFocused()
  await expect(titleInput(page)).toHaveValue(chapter.title)
  await expect(bodyInput(page)).toHaveValue(chapter.paragraphs.join('\n\n'))
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  await titleInput(page).fill(' ')
  await bodyInput(page).fill(' ')
  await save(page).click()
  await expect(titleInput(page)).toBeFocused()
  await expect(titleInput(page)).toHaveAccessibleDescription('请填写章标题。')
  await expect(bodyInput(page)).toHaveAccessibleDescription('段落之间空一行。 请填写章节正文。')

  const title = '留在本机的章节名'
  const paragraphs = ['船驶入雾中。', '另一段内容，含有 <括号>。']
  await titleInput(page).fill(title)
  await bodyInput(page).fill(paragraphs.join('\n\n'))
  const preview = page.getByRole('region', { name: '读者视角预览' })
  await expect(preview.getByRole('heading', { name: title })).toBeVisible()
  await expect(preview.locator('.reader-text p')).toHaveText(paragraphs)
  await expect(page.getByRole('status')).toHaveText('有未保存的更改')
  await save(page).click()
  await expect(page.getByRole('status')).toHaveText('已保存本地草稿')
  await page.reload()
  await expect(titleInput(page)).toHaveValue(title)
  await expect(bodyInput(page)).toHaveValue(paragraphs.join('\n\n'))

  await page.getByRole('link', { name: '查看已发布章节' }).click()
  await expect(page.getByRole('heading', { name: chapter.title, level: 1 })).toBeVisible()
  await expect(page.locator('.reader-text p').first()).toHaveText(chapter.paragraphs[0])
  await page.goto(draftPath(work.chapters[1].number))
  await expect(titleInput(page)).toHaveValue(work.chapters[1].title)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([])
})

test('R31 · preserve editor input when a newer draft exists or storage rejects a write', async ({ page, context }) => {
  const path = draftPath(chapter.number)
  await page.goto(path)
  const second = await context.newPage()
  await second.goto(path)
  await expect(titleInput(second)).toHaveValue(chapter.title)
  await titleInput(page).fill('已在第一标签页保存')
  await titleInput(second).fill('仍在第二标签页编辑')
  await save(page).click()
  await expect(page.getByRole('status')).toHaveText('已保存本地草稿')
  await save(second).click()
  await expect(second.getByRole('alert')).toContainText('本地草稿已在其他页面更新')
  await expect(titleInput(second)).toHaveValue('仍在第二标签页编辑')
  await second.reload()
  await expect(titleInput(second)).toHaveValue('已在第一标签页保存')

  await second.addInitScript(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('juanjian.admin.drafts.')) throw new DOMException('Storage unavailable', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await second.reload()
  await titleInput(second).fill('保存失败也仍可继续编辑')
  await save(second).click()
  await expect(second.getByRole('alert')).toContainText('无法保存本地草稿')
  await expect(titleInput(second)).toHaveValue('保存失败也仍可继续编辑')
  await page.reload()
  await expect(titleInput(page)).toHaveValue('已在第一标签页保存')
})

test('R32 · compare the published and current draft text without losing edits', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto(draftPath(chapter.number))
  const view = page.getByRole('group', { name: '草稿视图' })
  const compare = view.getByRole('button', { name: '对照已发布' })
  const edit = view.getByRole('button', { name: '编辑与预览' })
  await compare.press('Enter')
  await expect(compare).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('status')).toHaveText('标题一致，正文一致。')

  await edit.press('Enter')
  const title = '本地稿的新标题'
  await titleInput(page).fill(title)
  await bodyInput(page).fill(chapter.paragraphs.join('\n\n\n'))
  await compare.click()
  await expect(page.getByRole('status')).toHaveText('标题有改动，正文一致。')
  await expect(page.getByText('当前草稿包含未保存的更改。')).toBeVisible()

  await edit.click()
  await expect(titleInput(page)).toHaveValue(title)
  const newParagraphs = ['新的开头。', '新的第二段。']
  await bodyInput(page).fill(newParagraphs.join('\n\n'))
  await compare.click()
  await expect(page.getByRole('status')).toHaveText('标题有改动，正文有改动。')
  const published = page.getByRole('region', { name: '已发布章节', exact: true })
  const draft = page.getByRole('region', { name: '当前草稿', exact: true })
  await expect(published.getByRole('heading', { name: chapter.title })).toBeVisible()
  await expect(published.locator('.reader-text p')).toHaveText(chapter.paragraphs)
  await expect(draft.getByRole('heading', { name: title })).toBeVisible()
  await expect(draft.locator('.reader-text p')).toHaveText(newParagraphs)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  await edit.click()
  await expect(titleInput(page)).toHaveValue(title)
  await expect(bodyInput(page)).toHaveValue(newParagraphs.join('\n\n'))
  await expect(page.getByRole('status')).toHaveText('有未保存的更改')
  await page.reload()
  await expect(titleInput(page)).toHaveValue(chapter.title)
  await expect(bodyInput(page)).toHaveValue(chapter.paragraphs.join('\n\n'))
  await compare.click()
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([])
})

test('R33 · hand off a saved chapter revision and review it without publishing', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto(draftPath(chapter.number))
  await expect(downloadRevision(page)).toBeDisabled()
  await titleInput(page).fill('  交接标题  ')
  await bodyInput(page).fill('船驶入雾中。\n\n\n修订的第二段。')
  await expect(downloadRevision(page)).toBeDisabled()
  await save(page).click()
  await expect(downloadRevision(page)).toBeEnabled()
  await titleInput(page).fill('尚未保存的标题')
  await expect(downloadRevision(page)).toBeDisabled()
  await page.reload()
  await expect(downloadRevision(page)).toBeEnabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const path = testInfo.outputPath('revision.json')
  await saveRevisionFile(page, path)
  const file = await readFile(path, 'utf8')
  const revision = JSON.parse(file)
  expect(revision).toEqual({
    format: 'juanjian-chapter-revision',
    version: 1,
    bookId: work.id,
    chapterNumber: chapter.number,
    base: { title: chapter.title, paragraphs: chapter.paragraphs },
    draft: { title: '交接标题', paragraphs: ['船驶入雾中。', '修订的第二段。'] },
  })
  const review = reviewRevision(path)
  expect(review.status).toBe(0)
  expect(review.stdout).toContain(`《${work.title}》第 ${chapter.number} 章`)
  expect(review.stdout).toContain('标题有改动，正文有改动。')
  expect(review.stdout).toContain('+ "交接标题"')
  expect(review.stdout).toContain('+ "修订的第二段。"')
  expect(await readFile(path, 'utf8')).toBe(file)

  const invalidPath = testInfo.outputPath('invalid-revision.json')
  for (const [payload, message] of [
    ['{', '有效的 JSON'],
    [JSON.stringify({ ...revision, version: 2 }), '格式版本'],
    [JSON.stringify({ ...revision, draft: { ...revision.draft, paragraphs: [' '] } }), '缺少章标题或有效段落'],
    [JSON.stringify({ ...revision, chapterNumber: 999 }), '当前目录找不到'],
    [JSON.stringify({ ...revision, base: { ...revision.base, title: '旧的原文标题' } }), '与当前仓库版本不同'],
  ]) {
    await writeFile(invalidPath, payload)
    const failure = reviewRevision(invalidPath)
    expect(failure.status).toBe(1)
    expect(failure.stderr).toContain(message)
  }

  await page.getByRole('link', { name: '查看已发布章节' }).click()
  await expect(page.getByRole('heading', { name: chapter.title, level: 1 })).toBeVisible()
  await expect(page.locator('.reader-text p')).toHaveText(chapter.paragraphs)
})

test('R33 · require an explicit baseline review for a legacy draft', async ({ page }, testInfo) => {
  await page.goto(draftPath(chapter.number))
  await page.evaluate(({ key, draft }) => localStorage.setItem(key, JSON.stringify(draft)), {
    key: draftKey,
    draft: { title: '旧浏览器草稿', body: '继续保留的正文。' },
  })
  await page.reload()
  await expect(titleInput(page)).toHaveValue('旧浏览器草稿')
  await expect(downloadRevision(page)).toBeDisabled()
  await save(page).click()
  await expect(downloadRevision(page)).toBeDisabled()
  await page.getByRole('button', { name: '对照已发布' }).click()
  await page.getByRole('button', { name: '确认当前原文为基线' }).press('Enter')
  await expect(page.getByRole('button', { name: '编辑与预览' })).toBeFocused()
  await expect(downloadRevision(page)).toBeEnabled()
  await page.reload()
  const path = testInfo.outputPath('legacy.json')
  await saveRevisionFile(page, path)
  expect(reviewRevision(path).status).toBe(0)
  expect(JSON.parse(await readFile(path, 'utf8')).draft.title).toBe('旧浏览器草稿')
})

test('R33 · retain the original baseline when editing a stale draft', async ({ page }, testInfo) => {
  await page.goto(draftPath(chapter.number))
  await page.evaluate(({ key, draft }) => localStorage.setItem(key, JSON.stringify(draft)), {
    key: draftKey,
    draft: { title: '上一版本写的草稿', body: '修订正文。', base: { title: chapter.title, paragraphs: ['上一版本的原文。'] } },
  })
  await page.reload()
  await expect(page.getByText('已发布原文有更新。', { exact: false })).toBeVisible()
  await titleInput(page).fill('本次继续编辑的标题')
  await save(page).click()
  const path = testInfo.outputPath('stale.json')
  await saveRevisionFile(page, path)
  const review = reviewRevision(path)
  expect(review.status).toBe(1)
  expect(review.stderr).toContain('与当前仓库版本不同')
  expect(JSON.parse(await readFile(path, 'utf8')).base.paragraphs).toEqual(['上一版本的原文。'])

  await page.evaluate((key) => {
    const draft = JSON.parse(localStorage.getItem(key))
    localStorage.setItem(key, JSON.stringify({ ...draft, title: '其他页面的新标题' }))
  }, draftKey)
  await downloadRevision(page).click()
  await expect(page.getByRole('alert')).toContainText('本地草稿已在其他页面更新')
  await expect(titleInput(page)).toHaveValue('本次继续编辑的标题')
})
