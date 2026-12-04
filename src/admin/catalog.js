import { books } from '../data/catalog.js'

export function listPublishedWorks() {
  return books.map(({ id, title, author, genre, status, chapters }) => ({
    id,
    title,
    author,
    genre,
    status,
    chapterCount: chapters.length,
  }))
}
