import { books, chapterPath, getBook } from '../data/catalog.js'

function summarizeWork({ id, title, author, genre, status, chapters }) {
  return { id, title, author, genre, status, chapterCount: chapters.length }
}

export function listPublishedWorks() {
  return books.map(summarizeWork)
}

export function getPublishedWork(id) {
  const book = getBook(id)
  if (!book) return null
  return {
    ...summarizeWork(book),
    chapters: book.chapters.map((chapter) => ({
      number: chapter.number,
      title: chapter.title,
      readerPath: chapterPath(book, chapter),
    })),
  }
}
