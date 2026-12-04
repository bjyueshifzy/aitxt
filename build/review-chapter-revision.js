import { readFile } from 'node:fs/promises'
import { getPublishedChapter } from '../src/admin/catalog.js'
import { readChapterRevision } from '../src/admin/chapter-revision.js'
import { chapterChanges } from '../src/admin/chapter-text.js'

async function readPayload(filename) {
  let bytes
  try {
    bytes = await readFile(filename)
  } catch (error) {
    throw new Error(`无法读取修订文件（${error.code}）。`)
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new Error('修订文件需要使用 UTF-8 编码。')
  }
}

async function review(filename) {
  const { bookId, chapterNumber, base, draft } = readChapterRevision(await readPayload(filename))
  const published = getPublishedChapter(bookId, String(chapterNumber))
  if (!published) throw new Error(`当前目录找不到作品 ${bookId} 的第 ${chapterNumber} 章。`)

  const baseChanges = chapterChanges(published, base)
  if (baseChanges.title || baseChanges.body) throw new Error('修订所依据的原文与当前仓库版本不同。请核对当前发布版本后重新交接。')

  const changes = chapterChanges(base, draft)
  console.log(`校验通过 · 《${published.bookTitle}》第 ${chapterNumber} 章（${bookId}）`)
  console.log(`标题${changes.title ? '有改动' : '一致'}，正文${changes.body ? '有改动' : '一致'}。`)
  if (changes.title) {
    console.log(`- ${JSON.stringify(base.title)}`)
    console.log(`+ ${JSON.stringify(draft.title)}`)
  }
  if (changes.body) {
    console.log('原文段落')
    for (const paragraph of base.paragraphs) console.log(`- ${JSON.stringify(paragraph)}`)
    console.log('修订段落')
    for (const paragraph of draft.paragraphs) console.log(`+ ${JSON.stringify(paragraph)}`)
  }
}

try {
  const [, , filename, ...extra] = process.argv
  if (!filename || extra.length) throw new Error('用法 npm run review:chapter -- <修订文件.json>')
  await review(filename)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
