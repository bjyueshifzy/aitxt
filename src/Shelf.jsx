import { ArrowRight, Bookmark, BookOpen, Clock, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Cover } from './components/Discovery.jsx'
import { BookmarkButton, readingPath } from './components/LibraryActions.jsx'
import { getBook } from './data/catalog.js'
import { entriesByRecent, useLibrary } from './library.jsx'
import { usePageTitle } from './page-title.js'

export function RecentReading() {
  const { history } = useLibrary()
  const latest = entriesByRecent(history)[0]
  if (!latest) return null

  const [id, position] = latest
  const book = getBook(id)
  const chapter = book.chapters[position.chapter - 1]

  return (
    <section className="recent-reading" aria-label="最近阅读">
      <div className="heading-icon"><Clock size={20} aria-hidden="true" /></div>
      <div>
        <h2>接着读<span className="recent-title">{book.title}</span></h2>
        <p>第 {chapter.number} 章 · {chapter.title} · {Math.round(position.percent)}%</p>
      </div>
      <Link className="text-link" to={readingPath(book, position)}>继续阅读<ArrowRight size={17} aria-hidden="true" /></Link>
    </section>
  )
}

function ShelfRow({ book, position, isHistory }) {
  const { removeHistory } = useLibrary()
  const chapter = position && book.chapters[position.chapter - 1]
  const percentage = position && Math.round(position.percent)

  return (
    <li className="shelf-row">
      <Link to={`/book/${book.id}`} tabIndex={-1} aria-hidden="true"><Cover book={book} compact /></Link>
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
        <Link className="button button-primary" to={readingPath(book, position)}><BookOpen size={17} aria-hidden="true" />{position ? '继续阅读' : '开始阅读'}</Link>
        {isHistory ? (
          <button className="icon-button" type="button" aria-label={`移除《${book.title}》的阅读记录`} onClick={() => removeHistory(book.id)}><X size={18} aria-hidden="true" /></button>
        ) : (
          <BookmarkButton book={book} />
        )}
      </div>
    </li>
  )
}

export function Shelf() {
  usePageTitle('我的书架')
  const { bookmarks, history } = useLibrary()
  const [params] = useSearchParams()
  const isHistory = params.get('view') === 'history'
  const records = entriesByRecent(isHistory ? history : bookmarks)
  const EmptyIcon = isHistory ? Clock : Bookmark

  return (
    <div className="container interior-page shelf-page">
      <header className="page-heading">
        <h1>我的书架</h1>
        <p>收藏与阅读进度保存在当前浏览器中。</p>
      </header>
      <nav className="shelf-tabs" aria-label="书架视图">
        <Link to="/shelf" aria-current={isHistory ? undefined : 'page'}><Bookmark size={17} aria-hidden="true" />我的收藏 <span>{Object.keys(bookmarks).length}</span></Link>
        <Link to="/shelf?view=history" aria-current={isHistory ? 'page' : undefined}><Clock size={17} aria-hidden="true" />最近阅读 <span>{Object.keys(history).length}</span></Link>
      </nav>
      {records.length ? (
        <ul className="shelf-list">
          {records.map(([id]) => <ShelfRow key={id} book={getBook(id)} position={history[id]} isHistory={isHistory} />)}
        </ul>
      ) : (
        <div className="empty-state">
          <div className="empty-icon"><EmptyIcon size={25} aria-hidden="true" /></div>
          <h2>{isHistory ? '还没有阅读记录' : '书架还是空的'}</h2>
          <p>{isHistory ? '打开一章，你的阅读进度就会出现在这里。' : '在作品详情加入书架，下次来这里打开。'}</p>
          <Link className="button button-primary" to="/discover">去书库看看<ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      )}
    </div>
  )
}
