import { isChapterText, previewParagraphs } from './chapter-text.js'

const format = 'juanjian-chapter-revision'
const version = 1

export function createChapterRevision(bookId, chapterNumber, { base, title, body }) {
  return { format, version, bookId, chapterNumber, base, draft: { title: title.trim(), paragraphs: previewParagraphs(body) } }
}

export function readChapterRevision(payload) {
  let revision
  try {
    revision = JSON.parse(payload)
  } catch {
    throw new Error('修订文件不是有效的 JSON。')
  }

  if (revision?.format !== format) throw new Error('请选择卷间导出的章节修订文件。')
  if (revision.version !== version) throw new Error('此修订文件的格式版本暂不受支持。')
  if (typeof revision.bookId !== 'string' || !/^[a-z0-9-]+$/.test(revision.bookId)) throw new Error('修订文件的作品标识无效。')
  if (!Number.isSafeInteger(revision.chapterNumber) || revision.chapterNumber < 1) throw new Error('修订文件的章号无效。')
  if (!isChapterText(revision.base)) throw new Error('修订文件的原文版本缺少章标题或有效段落。')
  if (!isChapterText(revision.draft)) throw new Error('修订文件的草稿缺少章标题或有效段落。')
  return revision
}
