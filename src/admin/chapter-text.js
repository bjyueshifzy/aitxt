export function previewParagraphs(body) {
  return body.split(/\r?\n[ \t]*\r?\n/).map((paragraph) => paragraph.trim()).filter(Boolean)
}

export function isChapterText(text) {
  return typeof text?.title === 'string' && Boolean(text.title.trim()) &&
    Array.isArray(text.paragraphs) && text.paragraphs.length > 0 &&
    text.paragraphs.every((paragraph) => typeof paragraph === 'string' && Boolean(paragraph.trim()))
}

export function chapterChanges(before, after) {
  return {
    title: before.title !== after.title,
    body: before.paragraphs.length !== after.paragraphs.length ||
      before.paragraphs.some((paragraph, index) => paragraph !== after.paragraphs[index]),
  }
}
