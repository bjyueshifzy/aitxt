import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const novel = '/book/letters-from-the-mist'
const reader = '/read/letters-from-the-mist'
const legacyKey = 'juanjian.library.v1'
const positionKey = 'juanjian.library.v3.positions.letters-from-the-mist.1'
const bookmarkKey = 'juanjian.library.v3.bookmarks.letters-from-the-mist'
const historyRemovalDialog = (page) => page.getByRole('dialog', { name: '移除阅读记录？' })

async function removeReadingHistory(page) {
  await page.getByRole('button', { name: '移除《雾海来信》的阅读记录' }).click()
  await historyRemovalDialog(page).getByRole('button', { name: '确认移除' }).click()
}

test('R1–R3 · browse the showcase, filter genres, search, and open a chapter', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('雾海来信')
  await page.getByRole('button', { name: '下一部推荐' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('江南慢')
  await page.getByRole('button', { name: '雾海来信', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('雾海来信')

  const cards = page.locator('.book-card')
  await expect(cards).toHaveCount(6)
  await page.getByRole('button', { name: '悬疑', exact: true }).click()
  await expect(cards).toHaveCount(1)
  await expect(cards.first()).toContainText('第七站台')

  const search = page.getByRole('searchbox')
  await search.fill('闻昼 科幻')
  await search.press('Enter')
  await expect(page).toHaveURL(/\/discover\?q=/)
  await expect(cards).toHaveCount(1)
  await expect(cards.first()).toContainText('最后一条轨道')
  await page.reload()
  await expect(search).toHaveValue('闻昼 科幻')
  await expect(cards).toHaveCount(1)

  await search.fill('本书不存在')
  await page.getByRole('button', { name: '搜索', exact: true }).click()
  await expect(page.getByRole('heading', { name: '没有找到相关作品' })).toBeVisible()
  await page.getByRole('link', { name: '清除搜索' }).click()
  await expect(cards).toHaveCount(6)

  await page.getByRole('heading', { name: '雾海来信' }).click()
  await expect(page).toHaveURL(novel)
  await page.getByRole('link', { name: /没有落款的人/ }).click()
  await expect(page).toHaveURL(`${reader}/2`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('没有落款的人')
  expect(errors).toEqual([])
})

test('R3–R4 · chapter navigation, boundary controls, and invalid routes', async ({ page }) => {
  await page.goto(`${reader}/1`)
  const navigation = page.getByRole('navigation', { name: '章节导航' })
  await expect(navigation.getByRole('button', { name: '上一章' })).toBeDisabled()
  await navigation.getByRole('link', { name: '下一章' }).click()
  await expect(page.getByRole('heading', { name: '没有落款的人' })).toBeVisible()
  const directory = page.getByRole('group', { name: '阅读工具' }).getByRole('button', { name: '目录' })
  await directory.click()
  const dialog = page.getByRole('dialog', { name: '章节目录' })
  await expect(dialog.getByRole('link', { name: /没有落款的人/ })).toHaveAttribute('aria-current', 'page')
  await dialog.getByRole('link', { name: /灯塔之后/ }).click()
  await expect(page.getByRole('heading', { name: '灯塔之后' })).toBeVisible()
  await expect(dialog).toBeHidden()
  await expect(navigation.getByRole('link', { name: '下一章' })).toHaveCount(0)
  await navigation.getByRole('link', { name: '返回作品' }).click()
  await expect(page).toHaveURL(novel)

  await page.goto(`${reader}/99`)
  await expect(page.getByRole('heading', { name: '这个章节找不到了' })).toBeVisible()
  await page.getByRole('link', { name: '返回作品目录' }).click()
  await expect(page).toHaveURL(novel)
  await page.goto('/book/unknown')
  await expect(page.getByRole('heading', { name: '这部作品找不到了' })).toBeVisible()
  await page.goto('/does-not-exist')
  await expect(page.getByRole('heading', { name: '这个页面找不到了' })).toBeVisible()
})

test('R5, R7–R8 · persist bookmarks, an exact reading position, and display settings', async ({ page }) => {
  await page.goto(novel)
  const bookmark = page.getByRole('button', { name: '收藏《雾海来信》' })
  await bookmark.click()
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', { name: '开始阅读' }).click()
  await expect(page.getByRole('heading', { name: '海雾起时' })).toBeVisible()

  const settings = page.getByRole('button', { name: '阅读设置' })
  await settings.click()
  const dialog = page.getByRole('dialog', { name: '阅读设置' })
  await dialog.getByRole('button', { name: '字号 24', exact: true }).click()
  await dialog.getByRole('button', { name: '夜读', exact: true }).click()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(settings).toBeFocused()
  await expect(page.locator('.reader-text')).toHaveCSS('font-size', '24px')

  const y = await page.evaluate(() => {
    const target = Math.round((document.documentElement.scrollHeight - innerHeight) * 0.42)
    scrollTo(0, target)
    return target
  })
  await expect.poll(async () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).value.percent, positionKey)).toBeGreaterThan(35)
  await page.reload()
  await expect(page.locator('.reader')).toHaveClass(/theme-night/)
  await expect(page.locator('.reader-text')).toHaveCSS('font-size', '24px')
  await expect.poll(async () => Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(25)

  await page.getByRole('link', { name: '雾海来信', exact: true }).click()
  await page.getByRole('link', { name: '卷间首页' }).first().click()
  await expect(page.getByRole('region', { name: '最近阅读' }).getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', `${reader}/1`)
  await page.locator('.header-shelf').click()
  await expect(page.getByRole('link', { name: '雾海来信', exact: true })).toBeVisible()
  await page.reload()
  const cancel = page.getByRole('button', { name: '取消收藏《雾海来信》' })
  await cancel.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: '书架还是空的' })).toBeVisible()
  await expect(page.getByRole('link', { name: /我的收藏/ })).toBeFocused()
  await page.getByRole('link', { name: /最近阅读/ }).click()
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', `${reader}/1`)
  await removeReadingHistory(page)
  await expect(page.getByRole('heading', { name: '还没有阅读记录' })).toBeVisible()
})

test('R20 · confirm history removal and preserve the saved book and other reading records', async ({ page, context }) => {
  const historyPath = '/shelf?view=history'
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto(historyPath)
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({
    bookmarks: { 'letters-from-the-mist': 123 },
    history: {
      'letters-from-the-mist': { chapter: 2, updatedAt: 456, paragraph: 0, offset: 0, percent: 12 },
      'south-of-the-river': { chapter: 1, updatedAt: 123, paragraph: 0, offset: 0, percent: 24 },
    },
  })), legacyKey)
  await page.reload()
  const secondTab = await context.newPage()
  await secondTab.goto(historyPath)
  const remove = page.getByRole('button', { name: '移除《雾海来信》的阅读记录' })
  const dialog = historyRemovalDialog(page)
  const cancel = dialog.getByRole('button', { name: '取消' })

  await remove.focus()
  await page.keyboard.press('Enter')
  await expect(cancel).toBeFocused()
  await expect(dialog).toHaveAccessibleDescription('将移除《雾海来信》的所有章节进度。收藏会保留。')
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([])
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(remove).toBeFocused()
  await expect(secondTab.locator('.shelf-row')).toHaveCount(2)
  await expect(page.getByRole('link', { name: '雾海来信', exact: true })).toBeVisible()

  await remove.click()
  await cancel.click()
  await expect(remove).toBeFocused()
  await removeReadingHistory(page)
  await expect(page.getByRole('link', { name: /^最近阅读/ })).toBeFocused()
  await expect(page.locator('.shelf-row')).toHaveCount(1)
  await expect(secondTab.getByRole('link', { name: '雾海来信', exact: true })).toHaveCount(0)
  await expect(secondTab.getByRole('link', { name: '江南慢', exact: true })).toBeVisible()

  await page.reload()
  await expect(page.locator('.shelf-row')).toHaveCount(1)
  await page.getByRole('link', { name: /^我的收藏/ }).click()
  await expect(page.getByRole('link', { name: '雾海来信', exact: true })).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveCount(0)
})

test('R5 · malformed storage recovers and unavailable storage permits in-session use', async ({ page, context }) => {
  await page.goto(novel)
  await page.evaluate((key) => localStorage.setItem(key, '{malformed'), legacyKey)
  await page.reload()
  const bookmark = page.getByRole('button', { name: '收藏《雾海来信》' })
  await bookmark.click()
  await expect(bookmark).toHaveAttribute('aria-pressed', 'true')
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).value, bookmarkKey)
  expect(stored).toEqual(expect.any(Number))

  const blocked = await context.newPage()
  await blocked.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError') } })
  })
  await blocked.goto(novel)
  await expect(blocked.getByText(/浏览器暂时无法保存数据/)).toBeVisible()
  await blocked.getByRole('button', { name: '收藏《雾海来信》' }).click()
  await blocked.locator('.header-shelf').click()
  await expect(blocked.getByRole('link', { name: '雾海来信', exact: true })).toBeVisible()
  await blocked.close()
})

test('R6 · 320 px layout, keyboard focus, and reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: '跳到主要内容' })
  await expect(skip).toBeFocused()
  await expect(page.getByRole('searchbox')).toHaveCSS('font-size', '16px')
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
  const transition = await page.locator('.cover img').first().evaluate((image) => parseFloat(getComputedStyle(image).transitionDuration))
  expect(transition).toBeLessThan(0.001)

  for (const route of ['/', '/discover?q=verylongkeywordwithoutspacesverylongkeywordwithoutspaces', novel, `${reader}/1`, '/shelf']) {
    await page.goto(route)
    const pageWidth = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth,
    }))
    expect(pageWidth.content, route).toBeLessThanOrEqual(pageWidth.viewport)
  }
})

test('R6 · check common pages and reader dialog with axe', async ({ page }) => {
  for (const route of ['/', '/discover', novel, '/shelf', `${reader}/1`]) {
    await page.goto(route)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) })), route).toEqual([])
  }

  await page.getByRole('button', { name: '阅读设置' }).click()
  await page.getByRole('button', { name: '夜读', exact: true }).click()
  const background = await page.locator('.reader').evaluate((reader) => getComputedStyle(reader).backgroundColor)
  await expect(page.locator('html')).toHaveCSS('background-color', background)
  await expect(page.getByRole('button', { name: '恢复默认设置' })).toHaveCSS('transition-duration', '0s')
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([])
})


test('R4, R8 · keep the reading place through reflow and restart a chapter', async ({ page }) => {
  await page.goto(`${reader}/1`)
  await expect(page.getByRole('heading', { name: '海雾起时' })).toBeVisible()
  const readingPosition = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).value, positionKey)
  await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.48))
  await expect.poll(async () => (await readingPosition()).percent).toBeGreaterThan(40)
  const before = await readingPosition()

  await page.getByRole('button', { name: '阅读设置' }).click()
  const dialog = page.getByRole('dialog', { name: '阅读设置' })
  await dialog.getByRole('button', { name: '宽松', exact: true }).click()
  await expect(page.locator('.reader-text')).toHaveCSS('line-height', '45px')
  await page.keyboard.press('Escape')
  await expect.poll(async () => Math.abs((await readingPosition()).paragraph - before.paragraph)).toBeLessThan(2)

  await page.reload()
  await expect(page.locator('.reader-text')).toHaveCSS('line-height', '45px')
  await page.getByRole('button', { name: '阅读设置' }).click()
  await dialog.getByRole('button', { name: '恢复默认设置' }).click()
  await expect(page.locator('.reader-text')).toHaveCSS('line-height', '39px')
  await dialog.getByRole('button', { name: '回到章首' }).click()
  await expect(dialog).toBeHidden()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await expect.poll(async () => (await readingPosition()).percent).toBe(0)
})

test('R4, R9 · keep the same reading anchor when the viewport changes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 })
  await page.goto(`${reader}/1`)
  await expect(page.locator('.reader-text p').first()).toBeVisible()
  await page.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.48))

  const storedPosition = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).value, positionKey)
  await expect.poll(async () => (await storedPosition()).percent).toBeGreaterThan(40)
  const before = await storedPosition()
  const distanceFromAnchor = () => page.locator('.reader-text').evaluate((body, { paragraph, offset }) => {
    const bounds = body.children[paragraph].getBoundingClientRect()
    const next = body.children[paragraph + 1]?.getBoundingClientRect()
    const paragraphHeight = next ? next.top - bounds.top : bounds.height
    return Math.abs(bounds.top + paragraphHeight * offset - Math.min(210, innerHeight * 0.34))
  }, before)

  await page.setViewportSize({ width: 1024, height: 650 })
  await expect.poll(distanceFromAnchor).toBeLessThan(4)
  await page.setViewportSize({ width: 390, height: 720 })
  await expect.poll(distanceFromAnchor).toBeLessThan(4)
  await page.getByRole('link', { name: '雾海来信', exact: true }).click()
  await expect(page).toHaveURL(novel)
  expect(await storedPosition()).toEqual(before)
})

test('R5 · update open tabs without dropping other bookmarks', async ({ page, context }) => {
  const other = await context.newPage()
  await page.goto(novel)
  await other.goto('/book/south-of-the-river')
  await Promise.all([
    page.getByRole('button', { name: '收藏《雾海来信》' }).click(),
    other.getByRole('button', { name: '收藏《江南慢》' }).click(),
  ])
  await page.locator('.header-shelf').click()
  await expect(page.locator('.shelf-row')).toHaveCount(2)
  await other.getByRole('button', { name: '收藏《江南慢》' }).click()
  await expect(page.locator('.shelf-row')).toHaveCount(1)
  await expect(page.getByRole('link', { name: '雾海来信', exact: true })).toBeVisible()
})

test('R15 · filter shelf views locally and clear the query with the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto(novel)
  await page.getByRole('button', { name: '收藏《雾海来信》' }).click()
  await page.goto('/book/south-of-the-river')
  await page.getByRole('button', { name: '收藏《江南慢》' }).click()
  await page.goto(`${reader}/1`)
  await page.getByRole('heading', { name: '海雾起时' }).waitFor()
  await page.goto('/read/the-last-orbit/1')
  await page.locator('.reader-text p').first().waitFor()

  await page.goto('/shelf')
  const filter = page.getByRole('search', { name: '书架筛选' })
  const input = filter.getByRole('searchbox', { name: '搜索书架' })
  const rows = page.locator('.shelf-row')
  await expect(rows).toHaveCount(2)

  await input.fill('白汀')
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('雾海来信')
  await expect(filter.getByRole('status')).toHaveText('找到 1 部作品')
  await input.fill('最后一条')
  await expect(page.getByRole('heading', { name: '没有找到匹配作品' })).toBeVisible()
  await expect(page).toHaveURL('/shelf')

  await page.getByRole('link', { name: /最近阅读/ }).click()
  await expect(input).toHaveValue('最后一条')
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText('最后一条轨道')
  await expect(page).toHaveURL('/shelf?view=history')

  const clear = filter.getByRole('button', { name: '清除书架筛选' })
  await clear.focus()
  await page.keyboard.press('Enter')
  await expect(input).toHaveValue('')
  await expect(input).toBeFocused()
  await expect(rows).toHaveCount(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('R1, R3 · every catalog entry links to readable chapters and a loaded cover', async ({ page }) => {
  await page.goto('/discover')
  const hrefs = await page.locator('.book-card-link').evaluateAll((links) => links.map((link) => link.pathname))
  expect(hrefs).toHaveLength(6)

  for (const href of hrefs) {
    await page.goto(href)
    await expect.poll(() => page.locator('.book-overview img').evaluate((cover) => cover.complete && cover.naturalWidth > 0)).toBeTruthy()
    const chapters = await page.locator('.chapter-list a').evaluateAll((links) => links.map((link) => link.pathname))
    expect(chapters, href).toHaveLength(3)

    for (const chapter of chapters) {
      await page.goto(chapter)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('.reader-text p').first()).toBeVisible()
      expect(await page.locator('.reader-text p').count(), chapter).toBeGreaterThanOrEqual(5)
    }
  }
})


test('R5, R8 · read legacy records and keep an explicit removal after reload', async ({ page }) => {
  await page.goto('/discover')
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({
    bookmarks: { 'letters-from-the-mist': 123 },
    history: { 'letters-from-the-mist': { chapter: 2, updatedAt: 123, paragraph: 0, offset: 0, percent: 0 } },
    preferences: { fontSize: 24, theme: 'night' },
  })), legacyKey)

  await page.goto('/shelf')
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', `${reader}/2`)
  await page.getByRole('link', { name: '继续阅读' }).click()
  await expect(page.locator('.reader')).toHaveClass(/theme-night/)
  await expect(page.locator('.reader-text')).toHaveCSS('font-size', '24px')

  await page.goto('/shelf')
  await page.getByRole('button', { name: '取消收藏《雾海来信》' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: '书架还是空的' })).toBeVisible()
  await page.getByRole('link', { name: /最近阅读/ }).click()
  await removeReadingHistory(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: '还没有阅读记录' })).toBeVisible()
})

test('R9 · maintain both chapter positions across tabs, navigation, and reload', async ({ page, context }) => {
  const otherChapter = await context.newPage()
  await page.goto(`${reader}/1`)
  await otherChapter.goto(`${reader}/2`)

  async function readTo(tab, ratio) {
    const y = await tab.evaluate((part) => {
      const y = Math.round((document.documentElement.scrollHeight - innerHeight) * part)
      scrollTo(0, y)
      return y
    }, ratio)
    await expect.poll(() => tab.evaluate(() => Math.round(document.querySelector('progress').value))).toBeCloseTo(ratio * 100, -1)
    return y
  }

  const [firstY, secondY] = await Promise.all([readTo(page, 0.45), readTo(otherChapter, 0.65)])
  await expect.poll(() => page.evaluate(() => [1, 2].map((number) => JSON.parse(localStorage.getItem(`juanjian.library.v3.positions.letters-from-the-mist.${number}`)).value.percent))).toEqual([
    expect.closeTo(45, -1), expect.closeTo(65, -1),
  ])

  async function hasPosition(tab, y) {
    await expect.poll(async () => Math.abs((await tab.evaluate(() => scrollY)) - y)).toBeLessThan(25)
  }

  const toolBar = page.getByRole('group', { name: '阅读工具' })
  await toolBar.getByRole('button', { name: '目录' }).click()
  const directory = page.getByRole('dialog', { name: '章节目录' })
  await expect(directory.getByRole('link', { name: /海雾起时.*读到 \d+%/ })).toBeVisible()
  await directory.getByRole('link', { name: /没有落款的人.*读到 \d+%/ }).click()
  await hasPosition(page, secondY)
  await page.reload()
  await hasPosition(page, secondY)

  await page.getByRole('link', { name: '雾海来信', exact: true }).click()
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', `${reader}/2`)
  await page.getByRole('link', { name: /海雾起时.*读到 \d+%/ }).click()
  await hasPosition(page, firstY)

  await otherChapter.close()
  await page.goto('/shelf?view=history')
  await removeReadingHistory(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: '还没有阅读记录' })).toBeVisible()
  await page.goto(novel)
  await expect(page.getByRole('link', { name: /读到 \d+%/ })).toHaveCount(0)
})

test('R9 · read legacy v2 chapter positions and respect old bookmark removals', async ({ page }) => {
  await page.goto(novel)
  await page.evaluate(({ legacyKey, id }) => {
    localStorage.setItem(legacyKey, JSON.stringify({ bookmarks: { [id]: 123 }, history: { [id]: { chapter: 1, updatedAt: 123 } } }))
    localStorage.setItem(`juanjian.library.v2.bookmarks.${id}`, 'null')
    localStorage.setItem(`juanjian.library.v2.history.${id}`, JSON.stringify({ chapter: 2, updatedAt: 456, paragraph: 5, offset: 0.5, percent: 42 }))
  }, { legacyKey, id: 'letters-from-the-mist' })
  await page.reload()
  await expect(page.getByRole('button', { name: '收藏《雾海来信》' })).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('link', { name: /没有落款的人.*读到 42%/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /海雾起时/ }).locator('.chapter-position')).toHaveCount(0)
  await page.getByRole('link', { name: '继续阅读' }).click()
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
})

test('R9 · a delayed scroll save cannot restore history cleared from another tab', async ({ page, context }) => {
  const reading = await context.newPage()
  const clockStart = Date.now() - 60_000
  await reading.clock.install({ time: clockStart })
  await reading.clock.pauseAt(clockStart + 3_000)
  await reading.goto(`${reader}/1`)
  await expect(reading.getByRole('heading', { name: '海雾起时' })).toBeVisible()
  await page.goto('/shelf?view=history')
  const remove = page.getByRole('button', { name: '移除《雾海来信》的阅读记录' })
  await expect(remove).toBeVisible()

  await reading.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight / 2)
    window.dispatchEvent(new Event('scroll'))
  })
  await expect.poll(() => reading.locator('progress').evaluate((element) => element.value)).toBeGreaterThan(0)
  await removeReadingHistory(page)
  await reading.clock.runFor(350)
  await page.reload()
  await expect(page.getByRole('heading', { name: '还没有阅读记录' })).toBeVisible()
})

test('R13 · offer the next chapter from every resume entry after reaching the end', async ({ page }) => {
  async function reachEnd(number) {
    await page.goto(`${reader}/${number}`)
    await expect(page.locator('.reader-text p').first()).toBeVisible()
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await expect.poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).value.percent, `juanjian.library.v3.positions.letters-from-the-mist.${number}`)).toBe(100)
  }

  await page.goto(novel)
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ revision: Date.now(), value: { updatedAt: Date.now(), percent: 99.7 } })), positionKey)
  await page.reload()
  await expect(page.getByRole('link', { name: '继续阅读' })).toHaveAttribute('href', `${reader}/1`)

  await reachEnd(1)
  await page.goto(novel)
  await expect(page.getByRole('link', { name: '读下一章' })).toHaveAttribute('href', `${reader}/2`)
  await expect(page.getByRole('link', { name: /海雾起时.*读到章末/ })).toHaveAttribute('href', `${reader}/1`)
  await page.getByRole('button', { name: '收藏《雾海来信》' }).click()

  for (const path of ['/shelf', '/shelf?view=history']) {
    await page.goto(path)
    await expect(page.getByRole('link', { name: '读下一章' })).toHaveAttribute('href', `${reader}/2`)
  }

  await page.goto('/')
  await expect(page.getByRole('region', { name: '精选推荐' }).getByRole('link', { name: '读下一章' })).toHaveAttribute('href', `${reader}/2`)
  await page.getByRole('region', { name: '最近阅读' }).getByRole('link', { name: '读下一章' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('没有落款的人')
  await expect(page.locator('.reader-toolbar progress')).toHaveJSProperty('value', 0)

  await reachEnd(3)
  await page.goto(novel)
  await expect(page.getByRole('link', { name: '回到末章' })).toHaveAttribute('href', `${reader}/3`)
})
