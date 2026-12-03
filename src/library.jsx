import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { getBook } from './data/catalog.js'

const storageKey = 'juanjian.library.v1'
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

function parseLibrary(raw) {
  try {
    return sanitizeLibrary(JSON.parse(raw))
  } catch {
    return sanitizeLibrary(null)
  }
}

function readLibrary() {
  try {
    return { data: parseLibrary(localStorage.getItem(storageKey)), storageAvailable: true }
  } catch {
    return { data: sanitizeLibrary(null), storageAvailable: false }
  }
}

export function LibraryProvider({ children }) {
  const [state, setState] = useState(readLibrary)
  const current = useRef(state)

  const update = useCallback((change) => {
    const stored = current.current.storageAvailable ? readLibrary() : current.current
    const data = change(stored.storageAvailable ? stored.data : current.current.data)
    let storageAvailable = true

    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
    } catch {
      storageAvailable = false
    }

    current.current = { data, storageAvailable }
    setState(current.current)
  }, [])

  useEffect(() => {
    function sync(event) {
      if (!current.current.storageAvailable || (event.key !== storageKey && event.key !== null)) return
      if (event.storageArea !== localStorage) return
      current.current = { data: parseLibrary(event.newValue), storageAvailable: true }
      setState(current.current)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  const savePosition = useCallback((bookId, chapter, position) => {
    update((data) => ({
      ...data,
      history: {
        ...data.history,
        [bookId]: { chapter, ...position, updatedAt: Date.now() },
      },
    }))
  }, [update])

  function toggleBookmark(bookId) {
    update((data) => {
      const bookmarks = { ...data.bookmarks }
      if (Object.hasOwn(bookmarks, bookId)) delete bookmarks[bookId]
      else bookmarks[bookId] = Date.now()
      return { ...data, bookmarks }
    })
  }

  function removeHistory(bookId) {
    update((data) => {
      const history = { ...data.history }
      delete history[bookId]
      return { ...data, history }
    })
  }

  function changePreferences(preferences) {
    update((data) => ({ ...data, preferences: { ...data.preferences, ...preferences } }))
  }

  return (
    <LibraryContext.Provider value={{ ...state.data, storageAvailable: state.storageAvailable, savePosition, toggleBookmark, removeHistory, changePreferences }}>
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
