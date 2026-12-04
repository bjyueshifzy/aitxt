import { chapterPath } from './data/catalog.js'
import { paragraphAnchorId } from './paragraph-anchor.js'

const contextLength = 24

export function searchBookText(book, query) {
  const keyword = query.trim()
  if (!keyword) return []
  const literal = keyword.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&')
  const pattern = new RegExp(literal, 'iu')
  const results = []

  for (const chapter of book.chapters) {
    for (const [index, paragraph] of chapter.paragraphs.entries()) {
      const match = pattern.exec(paragraph)
      if (!match) continue
      const before = Array.from(paragraph.slice(0, match.index))
      const after = Array.from(paragraph.slice(match.index + match[0].length))
      const id = paragraphAnchorId(book.id, chapter, index)
      results.push({
        id,
        chapter,
        to: chapterPath(book, chapter, { passage: id }),
        prefix: `${before.length > contextLength ? '…' : ''}${before.slice(-contextLength).join('')}`,
        match: match[0],
        suffix: `${after.slice(0, contextLength).join('')}${after.length > contextLength ? '…' : ''}`,
      })
    }
  }

  return results
}
