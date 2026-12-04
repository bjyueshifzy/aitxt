const idPattern = /^([a-z0-9-]+)\.([1-9]\d*)\.([a-f0-9]{16})\.(0|[1-9]\d*)$/
const excerptLength = 48

function fingerprint(text) {
  let hash = 0xcbf29ce484222325n
  for (const character of text) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(character.codePointAt(0))) * 0x100000001b3n)
  }
  return hash.toString(16).padStart(16, '0')
}

export function parseParagraphBookmarkId(id) {
  const match = idPattern.exec(id)
  if (!match || match[0] !== id) return null
  const [, bookId, chapter, hash, occurrence] = match
  const chapterNumber = Number(chapter)
  const occurrenceIndex = Number(occurrence)
  if (!Number.isSafeInteger(chapterNumber) || !Number.isSafeInteger(occurrenceIndex)) return null
  return { bookId, chapterNumber, hash, occurrence: occurrenceIndex }
}

export function captureParagraphBookmark(bookId, chapter, paragraph) {
  const text = chapter.paragraphs[paragraph]
  const occurrence = chapter.paragraphs.slice(0, paragraph).filter((previous) => previous === text).length
  const characters = Array.from(text)
  const excerpt = characters.length > excerptLength ? `${characters.slice(0, excerptLength).join('')}…` : text
  return {
    id: `${bookId}.${chapter.number}.${fingerprint(text)}.${occurrence}`,
    value: { excerpt, updatedAt: Date.now() },
  }
}

export function findBookmarkedParagraph(id, bookId, chapter) {
  const target = parseParagraphBookmarkId(id)
  if (!target || target.bookId !== bookId || target.chapterNumber !== chapter.number) return -1

  let occurrence = 0
  for (const [index, paragraph] of chapter.paragraphs.entries()) {
    if (fingerprint(paragraph) !== target.hash) continue
    if (occurrence === target.occurrence) return index
    occurrence += 1
  }
  return -1
}

export function readParagraphBookmark(value) {
  const { excerpt, updatedAt } = value ?? {}
  if (typeof excerpt !== 'string' || !excerpt.trim() || Array.from(excerpt).length > excerptLength + 1 || !Number.isFinite(updatedAt)) return null
  return { excerpt, updatedAt }
}
