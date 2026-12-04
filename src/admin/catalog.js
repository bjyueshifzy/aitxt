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

export function getPublishedChapter(id, number) {
  const book = getBook(id)
  const chapter = book?.chapters.find((entry) => String(entry.number) === number)
  if (!chapter) return null
  return {
    bookTitle: book.title,
    author: book.author,
    number: chapter.number,
    title: chapter.title,
    paragraphs: chapter.paragraphs,
    body: chapter.paragraphs.join('\n\n'),
    readerPath: chapterPath(book, chapter),
  }
}
