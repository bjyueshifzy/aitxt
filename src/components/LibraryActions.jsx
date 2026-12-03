import { Bookmark, BookmarkCheck, CircleAlert } from 'lucide-react'
import { useLibrary } from '../library.jsx'
import { chapterPath } from '../data/catalog.js'

export function readingPath(book, position) {
  const chapter = book.chapters[(position?.chapter || 1) - 1]
  return chapterPath(book, chapter)
}

export function BookmarkButton({ book, compact = false }) {
  const { bookmarks, toggleBookmark } = useLibrary()
  const saved = Object.hasOwn(bookmarks, book.id)
  const Icon = saved ? BookmarkCheck : Bookmark

  return (
    <button
      className={compact ? 'reader-tool-button' : 'button button-secondary'}
      type="button"
      aria-label={`收藏《${book.title}》`}
      aria-pressed={saved}
      onClick={() => toggleBookmark(book.id)}
    >
      <Icon size={compact ? 20 : 18} aria-hidden="true" />
      <span>{saved ? '已收藏' : compact ? '收藏' : '加入书架'}</span>
    </button>
  )
}

export function StorageNotice() {
  const { storageAvailable } = useLibrary()
  if (storageAvailable) return null
  return (
    <p className="storage-notice" role="status">
      <CircleAlert size={18} aria-hidden="true" />
      浏览器暂时无法保存数据，收藏、进度和设置仅在当前页面会话中有效。
    </p>
  )
}
