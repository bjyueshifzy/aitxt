export const localBooksKey = 'juanjian.local-books.v1'
const storageLimit = 1_500_000
let previousPayload
let previousBooks = []

export function readLocalBooks() {
  try {
    const payload = localStorage.getItem(localBooksKey)
    if (payload === previousPayload) return previousBooks
    const books = JSON.parse(payload)
    previousPayload = payload
    previousBooks = Array.isArray(books) ? books.filter((book) => /^local-[a-f0-9]{64}$/.test(book?.id ?? '') && typeof book.title === 'string' &&
      Number.isFinite(book.characterCount) && Array.isArray(book.chapters) && book.chapters.length > 0 &&
      book.chapters.every((chapter, index) => chapter?.number === index + 1 && typeof chapter.title === 'string' && Number.isFinite(chapter.characterCount) &&
        Array.isArray(chapter.paragraphs) && chapter.paragraphs.length > 0 && chapter.paragraphs.every((paragraph) => typeof paragraph === 'string'))) : []
    return previousBooks
  } catch {
    return []
  }
}

function storeLocalBooks(books) {
  const payload = JSON.stringify(books)
  if (payload.length > storageLimit) throw new Error('导入后的本机书库已超过 150 万字符。可先移除不再阅读的文件。')
  try {
    localStorage.setItem(localBooksKey, payload)
  } catch {
    throw new Error('无法保存导入的作品。请检查浏览器存储设置或可用空间。')
  }
  window.dispatchEvent(new Event(localBooksKey))
  return books
}

function updateBooks(change) {
  const update = () => storeLocalBooks(change(readLocalBooks()))
  return navigator.locks ? navigator.locks.request(localBooksKey, update) : Promise.resolve().then(update)
}

export function addLocalBook(book) {
  return updateBooks((books) => books.some(({ id }) => id === book.id) ? books : [...books, book])
}

export function removeLocalBook(id) {
  return updateBooks((books) => books.filter((book) => book.id !== id))
}
