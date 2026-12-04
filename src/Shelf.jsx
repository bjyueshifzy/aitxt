import { useRef, useState } from 'react'
import { ArrowRight, Bookmark, BookOpen, Clock, Search, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Cover } from './components/Discovery.jsx'
import { readingAction } from './components/LibraryActions.jsx'
import { OfflineReading } from './components/OfflineReading.jsx'
import { ShelfBackup } from './components/ShelfBackup.jsx'
import { getBook, matchingBooks } from './data/catalog.js'
import { entriesByRecent, useLibrary } from './library.jsx'
import { usePageTitle } from './page-title.js'

export function RecentReading() {
  const { history } = useLibrary()
  const latest = entriesByRecent(history)[0]
  if (!latest) return null

  const [id, position] = latest
  const book = getBook(id)
  const chapter = book.chapters[position.chapter - 1]
  const action = readingAction(book, position)

  return (
    <section className="recent-reading" aria-label="最近阅读">
      <div className="heading-icon"><Clock size={20} aria-hidden="true" /></div>
      <div>
        <h2>接着读<span className="recent-title">{book.title}</span></h2>
        <p>第 {chapter.number} 章 · {chapter.title} · {Math.floor(position.percent)}%</p>
      </div>
      <Link className="text-link" to={action.to}>{action.label}<ArrowRight size={17} aria-hidden="true" /></Link>
    </section>
  )
}

function ShelfRow({ book, position, isHistory, onRemove }) {
  const chapter = position && book.chapters[position.chapter - 1]
  const percentage = position && Math.floor(position.percent)
  const action = readingAction(book, position)
  const removeLabel = isHistory ? `移除《${book.title}》的阅读记录` : `取消收藏《${book.title}》`

  return (
    <li className="shelf-row">
      <Cover book={book} compact />
      <div className="shelf-book">
        <Link className="shelf-title" to={`/book/${book.id}`}>{book.title}</Link>
        <p>{book.author} · {chapter ? `第 ${chapter.number} 章 · ${chapter.title}` : book.setting}</p>
        {position && (
          <div className="shelf-progress">
            <progress value={percentage} max="100" aria-label={`${book.title}当前章节进度`} />
            <span>{percentage}%</span>
          </div>
        )}
      </div>
      <div className="shelf-actions">
        <Link className="button button-primary" to={action.to}><BookOpen size={17} aria-hidden="true" />{action.label}</Link>
        <button
          className={isHistory ? 'icon-button' : 'button button-secondary'}
          type="button"
          aria-label={removeLabel}
          title={isHistory ? removeLabel : undefined}
          onClick={(event) => onRemove(book, event.currentTarget)}
        >
          <X size={18} aria-hidden="true" />
          {!isHistory && '取消收藏'}
        </button>
      </div>
    </li>
  )
}

export function Shelf() {
  usePageTitle('我的书架')
  const { bookmarks, history, removeHistory, setBookmark } = useLibrary()
  const [params] = useSearchParams()
  const [query, setQuery] = useState('')
  const [pendingRemoval, setPendingRemoval] = useState(null)
  const activeTab = useRef(null)
  const searchInput = useRef(null)
  const removalDialog = useRef(null)
  const removalTrigger = useRef(null)
  const isHistory = params.get('view') === 'history'
  const records = entriesByRecent(isHistory ? history : bookmarks)
  const bookmarkCount = Object.keys(bookmarks).length
  const historyCount = Object.keys(history).length
  const hasRecords = bookmarkCount + historyCount > 0
  const matchingIds = query.trim() ? new Set(matchingBooks({ query }).map(({ id }) => id)) : null
  const results = matchingIds ? records.filter(([id]) => matchingIds.has(id)) : records
  const noMatches = records.length > 0 && results.length === 0
  const EmptyIcon = noMatches ? Search : isHistory ? Clock : Bookmark
  const canRemove = pendingRemoval && Object.hasOwn(history, pendingRemoval.id)

  function clearFilter() {
    setQuery('')
    const focusTarget = hasRecords ? searchInput : activeTab
    focusTarget.current?.focus()
  }

  function requestRemoval(book, trigger) {
    if (!isHistory) {
      setBookmark(book.id, false)
      activeTab.current?.focus()
      return
    }

    removalTrigger.current = trigger
    setPendingRemoval(book)
    removalDialog.current.returnValue = ''
    removalDialog.current.showModal()
  }

  function confirmRemoval() {
    if (!canRemove) return
    removeHistory(pendingRemoval.id)
    removalDialog.current.close('removed')
  }

  function finishRemoval(event) {
    if (event.currentTarget.open) return
    const trigger = removalTrigger.current
    const focusTarget = event.currentTarget.returnValue === 'removed' || !trigger?.isConnected ? activeTab.current : trigger
    focusTarget?.focus()
    removalTrigger.current = null
    setPendingRemoval(null)
  }

  return (
    <div className="container interior-page shelf-page">
      <header className="page-heading">
        <h1>我的书架</h1>
        <p>收藏与阅读进度保存在当前浏览器中。</p>
      </header>
      <nav className="shelf-tabs" aria-label="书架视图">
        <Link ref={isHistory ? undefined : activeTab} to="/shelf" aria-current={isHistory ? undefined : 'page'}><Bookmark size={17} aria-hidden="true" />我的收藏 <span>{bookmarkCount}</span></Link>
        <Link ref={isHistory ? activeTab : undefined} to="/shelf?view=history" aria-current={isHistory ? 'page' : undefined}><Clock size={17} aria-hidden="true" />最近阅读 <span>{historyCount}</span></Link>
      </nav>
      {(hasRecords || query) && (
        <div className="search-field shelf-search" role="search" aria-label="书架筛选">
          <Search className="search-icon" size={18} aria-hidden="true" />
          <label className="sr-only" htmlFor="shelf-query">搜索书架</label>
          <input id="shelf-query" ref={searchInput} type="search" enterKeyHint="search" placeholder="搜索书架中的作品" value={query} onChange={(event) => setQuery(event.target.value)} />
          {query && (
            <button className="search-clear" type="button" aria-label="清除书架筛选" onClick={clearFilter}>
              <X size={16} aria-hidden="true" />
            </button>
          )}
          <p className="sr-only" role="status">{matchingIds ? `找到 ${results.length} 部作品` : ''}</p>
        </div>
      )}
      {results.length ? (
        <ul className="shelf-list">
          {results.map(([id]) => <ShelfRow key={id} book={getBook(id)} position={history[id]} isHistory={isHistory} onRemove={requestRemoval} />)}
        </ul>
      ) : (
        <div className="empty-state">
          <div className="empty-icon"><EmptyIcon size={25} aria-hidden="true" /></div>
          {noMatches ? <h2>没有找到匹配作品</h2> : (
            <>
              <h2>{isHistory ? '还没有阅读记录' : '书架还是空的'}</h2>
              <p>{isHistory ? '打开一章，你的阅读进度就会出现在这里。' : '在作品详情加入书架，下次来这里打开。'}</p>
              <Link className="button button-primary" to="/discover">去书库看看<ArrowRight size={17} aria-hidden="true" /></Link>
            </>
          )}
        </div>
      )}
      <dialog className="shelf-dialog" ref={removalDialog} aria-labelledby="remove-history-title" aria-describedby="remove-history-description" onClose={finishRemoval}>
        <h2 id="remove-history-title">移除阅读记录？</h2>
        <p id="remove-history-description">
          {canRemove ? `将移除《${pendingRemoval.title}》的所有章节进度。收藏会保留。` : '这部作品的阅读记录已移除。'}
        </p>
        <div className="shelf-dialog-actions">
          <button className="button button-secondary" type="button" onClick={() => removalDialog.current.close()}>取消</button>
          <button className="button button-danger" type="button" onClick={confirmRemoval} disabled={!canRemove}>确认移除</button>
        </div>
      </dialog>
      <ShelfBackup />
      <OfflineReading />
    </div>
  )
}
