const idPattern = /^([a-z0-9-]+)\.([1-9]\d*)\.([a-f0-9]{16})\.(0|[1-9]\d*)$/

function fingerprint(text) {
  let hash = 0xcbf29ce484222325n
  for (const character of text) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(character.codePointAt(0))) * 0x100000001b3n)
  }
  return hash.toString(16).padStart(16, '0')
}

export function parseParagraphAnchorId(id) {
  const match = idPattern.exec(id)
  if (!match || match[0] !== id) return null
  const [, bookId, chapter, hash, occurrence] = match
  const chapterNumber = Number(chapter)
  const occurrenceIndex = Number(occurrence)
  if (!Number.isSafeInteger(chapterNumber) || !Number.isSafeInteger(occurrenceIndex)) return null
  return { bookId, chapterNumber, hash, occurrence: occurrenceIndex }
}

export function paragraphAnchorId(bookId, chapter, paragraph) {
  const text = chapter.paragraphs[paragraph]
  const occurrence = chapter.paragraphs.slice(0, paragraph).filter((previous) => previous === text).length
  return `${bookId}.${chapter.number}.${fingerprint(text)}.${occurrence}`
}

export function findAnchoredParagraph(id, bookId, chapter) {
  const target = parseParagraphAnchorId(id)
  if (!target || target.bookId !== bookId || target.chapterNumber !== chapter.number) return -1

  let occurrence = 0
  for (const [index, paragraph] of chapter.paragraphs.entries()) {
    if (fingerprint(paragraph) !== target.hash) continue
    if (occurrence === target.occurrence) return index
    occurrence += 1
  }
  return -1
}
