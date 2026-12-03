import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { books, getBook } from './data/catalog.js'

const legacyKey = 'juanjian.library.v1'
const recordPrefix = 'juanjian.library.v2.'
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

const LibraryContext = createContext(null)

export function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}

function objectOrEmpty(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

function sanitizeLibrary(value) {
  const { bookmarks, history, preferences } = objectOrEmpty(value)
  const cleanBookmarks = Object.fromEntries(
    Object.entries(objectOrEmpty(bookmarks)).filter(([id, date]) => getBook(id) && Number.isFinite(date)),
  )
  const cleanHistory = {}

  for (const [id, position] of Object.entries(objectOrEmpty(history))) {
    const book = getBook(id)
    const { chapter, paragraph, offset, percent, updatedAt } = objectOrEmpty(position)
    if (!book || !Number.isSafeInteger(chapter) || !book.chapters[chapter - 1] || !Number.isFinite(updatedAt)) continue
    cleanHistory[id] = {
      chapter,
      updatedAt,
      paragraph: Number.isSafeInteger(paragraph) ? clamp(paragraph, 0, book.chapters[chapter - 1].paragraphs.length - 1) : 0,
      offset: Number.isFinite(offset) ? clamp(offset) : 0,
      percent: Number.isFinite(percent) ? clamp(percent, 0, 100) : 0,
    }
  }

  return {
    bookmarks: cleanBookmarks,
    history: cleanHistory,
    preferences: {
      fontSize: fontSizes.includes(preferences?.fontSize) ? preferences.fontSize : defaultPreferences.fontSize,
      theme: themes.some((theme) => theme.id === preferences?.theme) ? preferences.theme : defaultPreferences.theme,
      lineSpacing: lineSpacings.some((spacing) => spacing.id === preferences?.lineSpacing) ? preferences.lineSpacing : defaultPreferences.lineSpacing,
    },
  }
}

function parseStoredValue(raw) {
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function recordKey(section, key) {
  return `${recordPrefix}${section}.${key}`
}

function readLibrary() {
  try {
    const storage = localStorage
    const legacy = sanitizeLibrary(parseStoredValue(storage.getItem(legacyKey)))

    function readRecords(section, keys) {
      return Object.fromEntries(keys.map((key) => {
        const raw = storage.getItem(recordKey(section, key))
        // A stored null records an explicit removal, including for a legacy entry.
        return [key, raw === null ? legacy[section][key] : parseStoredValue(raw)]
      }))
    }

    const bookIds = books.map((book) => book.id)
    return {
      data: sanitizeLibrary({
        bookmarks: readRecords('bookmarks', bookIds),
        history: readRecords('history', bookIds),
        preferences: readRecords('preferences', Object.keys(defaultPreferences)),
      }),
      storageAvailable: true,
    }
  } catch {
    return { data: sanitizeLibrary(null), storageAvailable: false }
  }
}

export function LibraryProvider({ children }) {
  const [state, setState] = useState(readLibrary)
  const current = useRef(state)

  const writeRecords = useCallback((section, changes) => {
    const existing = current.current.data
    const values = { ...existing[section] }
    let storageAvailable = current.current.storageAvailable

    for (const [key, value] of Object.entries(changes)) {
      if (value === null) delete values[key]
      else values[key] = value

      try {
        localStorage.setItem(recordKey(section, key), JSON.stringify(value))
      } catch {
        storageAvailable = false
      }
    }

    current.current = { data: { ...existing, [section]: values }, storageAvailable }
    setState(current.current)
  }, [])

  useEffect(() => {
    function refresh() {
      if (!current.current.storageAvailable) return
      current.current = readLibrary()
      setState(current.current)
    }

    function sync(event) {
      const { key } = event
      if (key !== null && key !== legacyKey && !key.startsWith(recordPrefix)) return
      refresh()
    }

    window.addEventListener('storage', sync)
    refresh()
    return () => window.removeEventListener('storage', sync)
  }, [])

  const savePosition = useCallback((bookId, chapter, position) => {
    writeRecords('history', { [bookId]: { chapter, ...position, updatedAt: Date.now() } })
  }, [writeRecords])

  function setBookmark(bookId, saved) {
    writeRecords('bookmarks', { [bookId]: saved ? Date.now() : null })
  }

  function removeHistory(bookId) {
    writeRecords('history', { [bookId]: null })
  }

  function changePreferences(preferences) {
    writeRecords('preferences', preferences)
  }

  return (
    <LibraryContext.Provider value={{ ...state.data, storageAvailable: state.storageAvailable, savePosition, setBookmark, removeHistory, changePreferences }}>
      {children}
    </LibraryContext.Provider>
  )
}

export function useLibrary() {
  return useContext(LibraryContext)
}

export function entriesByRecent(entries) {
  return Object.entries(entries).sort(([, first], [, second]) => (second.updatedAt ?? second) - (first.updatedAt ?? first))
}
