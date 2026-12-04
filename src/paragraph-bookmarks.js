import { paragraphAnchorId } from './paragraph-anchor.js'

export { findAnchoredParagraph as findBookmarkedParagraph, parseParagraphAnchorId as parseParagraphBookmarkId } from './paragraph-anchor.js'

const excerptLength = 48

export function captureParagraphBookmark(bookId, chapter, paragraph) {
  const characters = Array.from(chapter.paragraphs[paragraph])
  const excerpt = characters.length > excerptLength ? `${characters.slice(0, excerptLength).join('')}…` : characters.join('')
  return { id: paragraphAnchorId(bookId, chapter, paragraph), value: { excerpt, updatedAt: Date.now() } }
}

export function readParagraphBookmark(value) {
  const { excerpt, updatedAt } = value ?? {}
  if (typeof excerpt !== 'string' || !excerpt.trim() || Array.from(excerpt).length > excerptLength + 1 || !Number.isFinite(updatedAt)) return null
  return { excerpt, updatedAt }
}
