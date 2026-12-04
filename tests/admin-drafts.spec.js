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
