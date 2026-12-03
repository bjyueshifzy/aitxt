import { getBook } from './data/catalog.js'
import { bookmarkRecord, defaultPreferences, positionRecord, preferenceRecord, validPreference } from './library-storage.js'

const format = 'juanjian-library'
const version = 1
const maxBytes = 256 * 1024

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function invalidBackup() {
  return new Error('备份内容不完整或已损坏。请选择卷间导出的 JSON 文件。')
}

export function downloadBackup({ bookmarks, positions, preferences }) {
  const createdAt = new Date().toISOString()
  const payload = JSON.stringify({ format, version, createdAt, bookmarks, positions, preferences }, null, 2)
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/json;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `卷间书架-${createdAt.slice(0, 10)}.json`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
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
  if (data.version !== version) throw new Error('此备份格式版本暂不受支持。')
  if (!isObject(data.bookmarks) || !isObject(data.positions) || !isObject(data.preferences)) throw invalidBackup()

  const bookmarks = {}
  const positions = {}
  const preferences = {}
  let skipped = 0

  for (const [id, savedAt] of Object.entries(data.bookmarks)) {
    if (!Number.isFinite(savedAt)) throw invalidBackup()
    if (!getBook(id)) skipped += 1
    else bookmarks[id] = savedAt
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

  return { bookmarks, positions, preferences, skipped }
}

export function planRestore(current, backup, {
  restoreBookmarks = true,
  restorePositions = true,
  restorePreferences = true,
} = {}) {
  const changes = {}
  const counts = { bookmarks: 0, positions: 0, preferences: 0 }

  if (restoreBookmarks) {
    for (const [id, savedAt] of Object.entries(backup.bookmarks)) {
      if (Object.hasOwn(current.bookmarks, id)) continue
      changes[bookmarkRecord(id)] = savedAt
      counts.bookmarks += 1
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
