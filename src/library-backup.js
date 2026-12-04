import { getBook } from './data/catalog.js'
import { downloadJson } from './download-json.js'
import { bookmarkRecord, defaultPreferences, paragraphBookmarkRecord, positionRecord, preferenceRecord, readLaterRecord, validPreference } from './library-storage.js'
import { parseParagraphBookmarkId, readParagraphBookmark } from './paragraph-bookmarks.js'

const format = 'juanjian-library'
const version = 2
const maxBytes = 256 * 1024

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function invalidBackup() {
  return new Error('备份内容不完整或已损坏。请选择卷间导出的 JSON 文件。')
}

export function downloadBackup({ bookmarks, readLater, paragraphBookmarks, positions, preferences }) {
  const createdAt = new Date().toISOString()
  downloadJson(`卷间书架-${createdAt.slice(0, 10)}.json`, { format, version, createdAt, bookmarks, readLater, paragraphBookmarks, positions, preferences })
}

export async function readBackup(file) {
  if (file.size > maxBytes) throw new Error('备份文件超过 256 KiB。请选择卷间导出的文件。')

  let data
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw invalidBackup()
  }

  if (!isObject(data) || data.format !== format) throw invalidBackup()
  if (data.version !== 1 && data.version !== version) throw new Error('此备份格式版本暂不受支持。')
  if (!isObject(data.bookmarks) || !isObject(data.positions) || !isObject(data.preferences)) throw invalidBackup()
  if (data.version === version && !isObject(data.paragraphBookmarks)) throw invalidBackup()
  if (Object.hasOwn(data, 'readLater') && !isObject(data.readLater)) throw invalidBackup()

  const bookmarks = {}
  const readLater = {}
  const paragraphBookmarks = {}
  const positions = {}
  const preferences = {}
  let skipped = 0

  for (const [id, savedAt] of Object.entries(data.bookmarks)) {
    if (!Number.isFinite(savedAt)) throw invalidBackup()
    if (!getBook(id)) skipped += 1
    else bookmarks[id] = savedAt
  }
  for (const [id, savedAt] of Object.entries(data.readLater ?? {})) {
    if (!Number.isFinite(savedAt)) throw invalidBackup()
    if (!getBook(id)) skipped += 1
    else readLater[id] = Math.min(savedAt, Date.now())
  }

  if (data.version === version) {
    for (const [id, value] of Object.entries(data.paragraphBookmarks)) {
      const target = parseParagraphBookmarkId(id)
      const bookmark = readParagraphBookmark(value)
      if (!target || !bookmark) throw invalidBackup()
      if (!getBook(target.bookId)?.chapters[target.chapterNumber - 1]) skipped += 1
      else paragraphBookmarks[id] = { ...bookmark, updatedAt: Math.min(bookmark.updatedAt, Date.now()) }
    }
  }

  for (const [id, chapters] of Object.entries(data.positions)) {
    if (!isObject(chapters)) throw invalidBackup()
    const book = getBook(id)

    for (const [number, position] of Object.entries(chapters)) {
      if (!isObject(position) || !Number.isSafeInteger(position.chapter) || position.chapter < 1 || String(position.chapter) !== number) throw invalidBackup()
      const { chapter, updatedAt, paragraph, offset, percent } = position
      if (!Number.isFinite(updatedAt) || !Number.isSafeInteger(paragraph) || paragraph < 0 || !Number.isFinite(offset) || offset < 0 || offset > 1 || !Number.isFinite(percent) || percent < 0 || percent > 100) throw invalidBackup()

      const content = book?.chapters[chapter - 1]
      if (!content) {
        skipped += 1
        continue
      }
      positions[id] ??= {}
      positions[id][chapter] = { chapter, updatedAt: Math.min(updatedAt, Date.now()), paragraph: Math.min(paragraph, content.paragraphs.length - 1), offset, percent }
    }
  }

  for (const name of Object.keys(defaultPreferences)) {
    const value = data.preferences[name]
    if (!validPreference(name, value)) throw invalidBackup()
    preferences[name] = value
  }

  return { bookmarks, readLater, paragraphBookmarks, positions, preferences, skipped }
}

export function planRestore(current, backup, {
  restoreBookmarks = true,
  restoreReadLater = true,
  restoreParagraphBookmarks = true,
  restorePositions = true,
  restorePreferences = true,
} = {}) {
  const changes = {}
  const counts = { bookmarks: 0, readLater: 0, paragraphBookmarks: 0, positions: 0, preferences: 0 }

  if (restoreBookmarks) {
    for (const [id, savedAt] of Object.entries(backup.bookmarks)) {
      if (Object.hasOwn(current.bookmarks, id)) continue
      changes[bookmarkRecord(id)] = savedAt
      counts.bookmarks += 1
    }
  }
  if (restoreReadLater) {
    for (const [id, savedAt] of Object.entries(backup.readLater ?? {})) {
      if (Object.hasOwn(current.readLater, id)) continue
      changes[readLaterRecord(id)] = savedAt
      counts.readLater += 1
    }
  }

  if (restoreParagraphBookmarks) {
    for (const [id, value] of Object.entries(backup.paragraphBookmarks)) {
      if (Object.hasOwn(current.paragraphBookmarks, id)) continue
      changes[paragraphBookmarkRecord(id)] = value
      counts.paragraphBookmarks += 1
    }
  }

  if (restorePositions) {
    for (const [id, chapters] of Object.entries(backup.positions)) {
      for (const position of Object.values(chapters)) {
        const present = current.positions[id]?.[position.chapter]
        if (present && present.updatedAt >= position.updatedAt) continue
        changes[positionRecord(id, position.chapter)] = position
        counts.positions += 1
      }
    }
  }

  if (restorePreferences) {
    for (const [name, value] of Object.entries(backup.preferences)) {
      if (current.preferences[name] === value) continue
      changes[preferenceRecord(name)] = value
      counts.preferences += 1
    }
  }

  return { changes, counts }
}
