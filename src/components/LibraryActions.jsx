import { Bookmark, BookmarkCheck, CircleAlert, ListPlus } from 'lucide-react'
import { useLibrary } from '../library.jsx'
import { chapterPath } from '../data/catalog.js'

export function readingAction(book, position) {
  const chapter = book.chapters[(position?.chapter ?? 1) - 1]
  if (position?.percent === 100) {
    const next = book.chapters[chapter.number]
    if (next) return { to: chapterPath(book, next), label: '读下一章' }
    return { to: chapterPath(book, chapter), label: '回到末章' }
  }
  return { to: chapterPath(book, chapter), label: position ? '继续阅读' : '开始阅读' }
}

export function ChapterProgress({ position }) {
  if (!position) return null
  const label = position.percent >= 100 ? '读到章末' : position.percent > 0 ? `读到 ${Math.max(1, Math.floor(position.percent))}%` : '已打开'
  return <span className="chapter-position">{label}</span>
}

export function BookmarkButton({ book, compact = false }) {
  const { bookmarks, setBookmark } = useLibrary()
  const saved = Object.hasOwn(bookmarks, book.id)
  const Icon = saved ? BookmarkCheck : Bookmark

  return (
    <button
      className={compact ? 'reader-tool-button' : 'button button-secondary'}
      type="button"
      aria-label={`收藏《${book.title}》`}
      aria-pressed={saved}
      onClick={() => setBookmark(book.id, !saved)}
    >
      <Icon size={compact ? 20 : 18} aria-hidden="true" />
      <span>收藏</span>
    </button>
  )
}

export function ReadLaterButton({ book }) {
  const { readLater, setReadLater } = useLibrary()
  const queued = Object.hasOwn(readLater, book.id)
  return (
    <button className="button button-secondary" type="button" aria-pressed={queued} onClick={() => setReadLater(book.id, !queued)}>
      <ListPlus size={18} aria-hidden="true" /><span>{queued ? '已加入待读' : '加入待读'}</span>
    </button>
  )
}

export function StorageNotice() {
  const { storageAvailable } = useLibrary()
  if (storageAvailable) return null
  return (
    <p className="storage-notice" role="status">
      <CircleAlert size={18} aria-hidden="true" />
      浏览器暂时无法保存数据，收藏、段落书签、进度和设置仅在当前页面会话中有效。
    </p>
  )
}
