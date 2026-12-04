import { readableBooks } from './data/catalog.js'
import { localBooksKey } from './local-books.js'
import { parseParagraphBookmarkId, readParagraphBookmark } from './paragraph-bookmarks.js'

const legacyKey = 'juanjian.library.v1'
const previousPrefix = 'juanjian.library.v2.'
const prefix = 'juanjian.library.v3.'
const batchPrefix = `${prefix}batch.`
const paragraphBookmarkPrefix = 'paragraphBookmarks.'

export const fontSizes = [16, 18, 20, 22, 24, 26]
export const themes = [
  { id: 'paper', name: '素白' },
  { id: 'sepia', name: '暖纸' },
  { id: 'night', name: '夜读' },
]
export const lineSpacings = [
  { id: 'compact', name: '紧凑', height: 1.65 },
  { id: 'standard', name: '标准', height: 1.95 },
  { id: 'wide', name: '宽松', height: 2.25 },
]
export const defaultPreferences = { fontSize: 20, theme: 'paper', lineSpacing: 'standard' }

export const bookmarkRecord = (bookId) => `bookmarks.${bookId}`
export const readLaterRecord = (bookId) => `readLater.${bookId}`
export const paragraphBookmarkRecord = (id) => `${paragraphBookmarkPrefix}${id}`
export const positionRecord = (bookId, chapter) => `positions.${bookId}.${chapter}`
export const clearHistoryRecord = (bookId) => `cleared.${bookId}`
export const preferenceRecord = (name) => `preferences.${name}`

const preferenceNames = Object.keys(defaultPreferences)

export function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}

export function objectOrEmpty(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

export function validPreference(name, value) {
  if (name === 'fontSize') return fontSizes.includes(value)
  if (name === 'theme') return themes.some(({ id }) => id === value)
  return name === 'lineSpacing' && lineSpacings.some(({ id }) => id === value)
}

function sanitizePosition(value, chapter) {
  const { paragraph, offset, percent, updatedAt } = objectOrEmpty(value)
  if (!Number.isFinite(updatedAt)) return null
  return {
    chapter: chapter.number,
    updatedAt,
    paragraph: Number.isSafeInteger(paragraph) ? clamp(paragraph, 0, chapter.paragraphs.length - 1) : 0,
    offset: Number.isFinite(offset) ? clamp(offset) : 0,
    percent: Number.isFinite(percent) ? clamp(percent, 0, 100) : 0,
  }
}

function parse(raw) {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function readPrevious(storage, books) {
  const legacy = objectOrEmpty(parse(storage.getItem(legacyKey)))
  const records = {}

  function previousValue(section, name) {
    const raw = storage.getItem(`${previousPrefix}${section}.${name}`)
    return raw === null ? objectOrEmpty(legacy[section])[name] : parse(raw)
  }

  for (const book of books) {
    const bookmark = previousValue('bookmarks', book.id)
    if (Number.isFinite(bookmark)) records[bookmarkRecord(book.id)] = { revision: 0, value: bookmark }

    const position = previousValue('history', book.id)
    if (Number.isSafeInteger(position?.chapter) && book.chapters[position.chapter - 1]) {
      records[positionRecord(book.id, position.chapter)] = { revision: 0, value: position }
    }
  }

  for (const name of preferenceNames) {
    const value = previousValue('preferences', name)
    if (validPreference(name, value)) records[preferenceRecord(name)] = { revision: 0, value }
  }

  return records
}

function recordOrNull(value) {
  return Number.isSafeInteger(value?.revision) && value.revision > 0 && Object.hasOwn(value, 'value') ? value : null
}

function readStorage() {
  const storage = localStorage
  const books = readableBooks()
  const records = readPrevious(storage, books)
  const keys = Object.keys(storage)
  const batches = keys.filter((key) => key.startsWith(batchPrefix)).sort().map((key) => [key, objectOrEmpty(parse(storage.getItem(key)))])
  const names = new Set([
    ...books.flatMap((book) => [
      bookmarkRecord(book.id),
      readLaterRecord(book.id),
      clearHistoryRecord(book.id),
      ...book.chapters.map(({ number }) => positionRecord(book.id, number)),
    ]),
    ...preferenceNames.map(preferenceRecord),
  ])

  function addParagraphBookmarkName(name) {
    if (name.startsWith(paragraphBookmarkPrefix) && parseParagraphBookmarkId(name.slice(paragraphBookmarkPrefix.length))) names.add(name)
  }

  for (const key of keys) {
    if (key.startsWith(prefix)) addParagraphBookmarkName(key.slice(prefix.length))
  }
  for (const [, batch] of batches) Object.keys(batch).forEach(addParagraphBookmarkName)

  for (const name of names) {
    const direct = recordOrNull(parse(storage.getItem(`${prefix}${name}`)))

    if (direct) records[name] = direct
    for (const [, batch] of batches) {
      const imported = recordOrNull(batch[name])
      if (imported && imported.revision > (records[name]?.revision ?? -1)) records[name] = imported
    }
  }

  return { records, batches, storageAvailable: true }
}

export function readLibrary() {
  try {
    return readStorage()
  } catch {
    return { records: {}, batches: [], storageAvailable: false }
  }
}

export function isLibraryStorageEvent(key) {
  return key === null || key === localBooksKey || key === legacyKey || key.startsWith(prefix) || key.startsWith(previousPrefix)
}

export function libraryData({ records }) {
  const bookmarks = {}
  const readLater = {}
  const paragraphBookmarks = {}
  const history = {}
  const positions = {}
  const preferences = { ...defaultPreferences }
  const books = readableBooks()
  const bookIds = new Set(books.map(({ id }) => id))

  for (const book of books) {
    const bookmark = records[bookmarkRecord(book.id)]?.value
    if (Number.isFinite(bookmark)) bookmarks[book.id] = bookmark
    const later = records[readLaterRecord(book.id)]?.value
    if (Number.isFinite(later)) readLater[book.id] = later

    const clearedAt = records[clearHistoryRecord(book.id)]?.revision ?? -1
    let latestRevision = -1
    for (const chapter of book.chapters) {
      const entry = records[positionRecord(book.id, chapter.number)]
      if (!entry || entry.revision <= clearedAt) continue
      const position = sanitizePosition(entry.value, chapter)
      if (!position) continue

      positions[book.id] ??= {}
      positions[book.id][chapter.number] = position
      const latest = history[book.id]
      if (!latest || position.updatedAt > latest.updatedAt || (position.updatedAt === latest.updatedAt && entry.revision > latestRevision)) {
        history[book.id] = position
        latestRevision = entry.revision
      }
    }
  }

  for (const name of preferenceNames) {
    const value = records[preferenceRecord(name)]?.value
    if (validPreference(name, value)) preferences[name] = value
  }

  for (const [name, { value }] of Object.entries(records)) {
    if (!name.startsWith(paragraphBookmarkPrefix)) continue
    const id = name.slice(paragraphBookmarkPrefix.length)
    const target = parseParagraphBookmarkId(id)
    if (target?.bookId.startsWith('local-') && !bookIds.has(target.bookId)) continue
    const bookmark = readParagraphBookmark(value)
    if (bookmark) paragraphBookmarks[id] = bookmark
  }

  return { bookmarks, readLater, paragraphBookmarks, history, positions, preferences }
}

export function addRecords(state, changes) {
  const revision = Object.values(state.records).reduce((next, record) => Math.max(next, record.revision + 1), Date.now())
  return Object.fromEntries(Object.entries(changes).map(([name, value]) => [name, { revision, value }]))
}

export function persistRecords(state, entries, atomic = false) {
  const updated = { ...state, records: { ...state.records, ...entries } }
  if (!state.storageAvailable) return updated

  if (atomic || Object.keys(entries).length > 1) {
    // Unique keys let separate tabs commit batches without overwriting each other.
    const key = batchPrefix + crypto.getRandomValues(new Uint32Array(4)).join('-')
    localStorage.setItem(key, JSON.stringify(entries))
    updated.batches = [...state.batches, [key, entries]]

    // Remove only batches fully superseded by this successful write.
    for (const [olderKey, olderEntries] of state.batches) {
      if (!Object.entries(olderEntries).every(([name, entry]) => entries[name]?.revision > entry?.revision)) continue
      try {
        localStorage.removeItem(olderKey)
      } catch {
        // The newer batch is already committed and wins even if cleanup fails.
      }
    }
  } else {
    for (const [name, entry] of Object.entries(entries)) {
      localStorage.setItem(`${prefix}${name}`, JSON.stringify(entry))
    }
  }

  return updated
}
