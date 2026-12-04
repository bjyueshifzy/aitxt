import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { planRestore } from './library-backup.js'
import { addRecords, bookmarkRecord, clearHistoryRecord, isLibraryStorageEvent, libraryData, paragraphBookmarkRecord, persistRecords, positionRecord, preferenceRecord, readLaterRecord, readLibrary } from './library-storage.js'
import { readParagraphBookmark } from './paragraph-bookmarks.js'
import { localBooksKey } from './local-books.js'

const LibraryContext = createContext(null)

export function LibraryProvider({ children }) {
  const [state, setState] = useState(readLibrary)
  const current = useRef(state)

  const updateState = useCallback((next) => {
    current.current = next
    setState(next)
  }, [])

  const writeRecords = useCallback((changes, canWrite) => {
    if (current.current.storageAvailable) {
      const stored = readLibrary()
      if (stored.storageAvailable) current.current = stored
    }
    const previous = current.current
    if (canWrite && !canWrite(previous.records)) return false
    const entries = addRecords(previous, changes)

    try {
      updateState(persistRecords(previous, entries))
    } catch {
      updateState(persistRecords({ ...previous, storageAvailable: false }, entries))
    }
    return true
  }, [updateState])

  useEffect(() => {
    function refresh() {
      if (!current.current.storageAvailable) return
      const stored = readLibrary()
      updateState(stored.storageAvailable ? stored : { ...current.current, storageAvailable: false })
    }

    function sync(event) {
      if (isLibraryStorageEvent(event.key)) refresh()
    }

    window.addEventListener('storage', sync)
    window.addEventListener(localBooksKey, refresh)
    refresh()
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener(localBooksKey, refresh)
    }
  }, [updateState])

  const savePosition = useCallback((bookId, chapter, position) => {
    const name = positionRecord(bookId, chapter)
    const updatedAt = position.updatedAt ?? Date.now()
    writeRecords({ [name]: { ...position, updatedAt } }, (records) => {
      const cleared = records[clearHistoryRecord(bookId)]
      const previous = records[name]
      if (cleared && updatedAt <= cleared.value) return false
      const previousTime = previous?.value?.updatedAt
      return !Number.isFinite(previousTime) || previousTime > Date.now() || previous.revision <= (cleared?.revision ?? -1) || updatedAt >= previousTime
    })
  }, [writeRecords])

  function setBookmark(bookId, saved) {
    writeRecords({ [bookmarkRecord(bookId)]: saved ? Date.now() : null })
  }

  function setReadLater(bookId, saved) {
    writeRecords({ [readLaterRecord(bookId)]: saved ? Date.now() : null })
  }

  function addParagraphBookmark(id, value) {
    const name = paragraphBookmarkRecord(id)
    return writeRecords({ [name]: value }, (records) => !readParagraphBookmark(records[name]?.value))
  }

  function removeParagraphBookmark(id) {
    const name = paragraphBookmarkRecord(id)
    writeRecords({ [name]: null }, (records) => Boolean(records[name]?.value))
  }

  function removeHistory(bookId) {
    writeRecords({ [clearHistoryRecord(bookId)]: Date.now() })
  }

  function changePreferences(preferences) {
    writeRecords(Object.fromEntries(Object.entries(preferences).map(([name, value]) => [preferenceRecord(name), value])))
  }

  function restoreBackup(backup, options) {
    if (!current.current.storageAvailable) return null
    const stored = readLibrary()
    if (!stored.storageAvailable) return null

    const { changes, counts } = planRestore(libraryData(stored), backup, options)
    if (Object.keys(changes).length === 0) return counts

    try {
      updateState(persistRecords(stored, addRecords(stored, changes), true))
      return counts
    } catch {
      return null
    }
  }

  const value = { ...libraryData(state), storageAvailable: state.storageAvailable, savePosition, setBookmark, setReadLater, addParagraphBookmark, removeParagraphBookmark, removeHistory, changePreferences, restoreBackup }
  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
}

export function useLibrary() {
  return useContext(LibraryContext)
}

export function entriesByRecent(entries) {
  return Object.entries(entries).sort(([, first], [, second]) => (second.updatedAt ?? second) - (first.updatedAt ?? first))
}
