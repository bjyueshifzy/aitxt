import { useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Compass, Search } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { BookGrid, Cover, GenreFilters, Spotlight } from './components/Discovery.jsx'
import { BookSearch } from './components/BookSearch.jsx'
import { chapterPath, genres, getBook, lengthLabel, matchingBooks } from './data/catalog.js'
import { featuredCollection } from './data/collections.js'
import { RecentReading } from './Shelf.jsx'
import { BookmarkButton, ChapterProgress, ReadLaterButton, readingAction } from './components/LibraryActions.jsx'
import { useLibrary } from './library.jsx'
import { usePageTitle } from './page-title.js'

export function Home() {
  usePageTitle()
  const [genre, setGenre] = useState('')
  const items = matchingBooks({ genre })

  return (
    <div className="container home-page">
      <Spotlight />
      <RecentReading />
      <section className="discovery-section" aria-labelledby="discovery-title">
        <div className="section-heading">
          <div className="heading-icon"><Compass size={22} strokeWidth={1.8} aria-hidden="true" /></div>
          <h2 id="discovery-title">发现好书</h2>
          <Link className="text-link" to="/discover">浏览书库<ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
        <GenreFilters current={genre} onChange={setGenre} />
        <p className="sr-only" role="status">{genre || '全部题材'}，共 {items.length} 部作品</p>
        <BookGrid items={items} />
      </section>
      <section className="featured-collection" aria-labelledby="featured-collection-title">
        <div>
          <h2 id="featured-collection-title">{featuredCollection.title}</h2>
          <p>{featuredCollection.description}</p>
        </div>
        <Link className="button button-secondary" to={`/discover?collection=${featuredCollection.id}`}>浏览主题选集<ArrowRight size={16} aria-hidden="true" /></Link>
      </section>
    </div>
  )
}

export function Discover() {
  usePageTitle('书库')
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || ''
  const requestedGenre = params.get('genre')
  const genre = genres.includes(requestedGenre) ? requestedGenre : ''
  const collection = params.get('collection') === featuredCollection.id ? featuredCollection : null
  const items = matchingBooks({ genre, query }).filter((book) => !collection || Object.hasOwn(collection.notes, book.id))
  const clearedSearch = new URLSearchParams(params)
  clearedSearch.delete('q')

  function changeGenre(value) {
    const next = new URLSearchParams(params)
    if (value) next.set('genre', value)
    else next.delete('genre')
    setParams(next)
  }

  return (
    <div className="container interior-page">
      <header className="page-heading">
        <h1>{collection?.title ?? '书库'}</h1>
        <p>{collection?.description ?? '按题材浏览，或搜索你想读的作品。'}</p>
        {collection && <Link className="text-link" to="/discover">查看完整书库<ArrowRight size={16} aria-hidden="true" /></Link>}
      </header>
      <GenreFilters current={genre} onChange={changeGenre} />
      <div className="result-summary">
        <p role="status">{query.trim() && <strong>“{query.trim()}” </strong>}共 {items.length} 部作品</p>
        {query.trim() && <Link className="text-link" to={{ pathname: '/discover', search: clearedSearch.toString() }}>清除搜索</Link>}
      </div>
      {items.length > 0 ? <section aria-label="作品列表"><h2 className="sr-only">作品列表</h2><BookGrid items={items} notes={collection?.notes} /></section> : (
        <div className="empty-state">
          <div className="empty-icon"><Search size={25} aria-hidden="true" /></div>
          <h2>没有找到相关作品</h2>
          <p>试试其他关键词，或查看全部作品。</p>
          <Link className="button button-primary" to="/discover">查看全部作品<ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      )}
    </div>
  )
}

export function BookDetails() {
  const { bookId: routeId } = useParams()
  const [params] = useSearchParams()
  const bookId = routeId === 'local' ? params.get('book') : routeId
  const book = getBook(bookId)
  const { history, positions } = useLibrary()
  const position = history[bookId]
  usePageTitle(book?.title || '作品未找到')

  if (!book) {
    return (
      <section className="container missing-page">
        <div className="empty-icon"><BookOpen size={26} aria-hidden="true" /></div>
        <h1>这部作品找不到了</h1>
        <Link className="button button-primary" to="/discover">返回书库</Link>
      </section>
    )
  }

  const action = readingAction(book, position)
  return (
    <div className="container interior-page details-page">
      <Link className="back-link" to={routeId === 'local' ? '/shelf' : '/discover'}><ArrowLeft size={17} aria-hidden="true" />{routeId === 'local' ? '返回书架' : '返回书库'}</Link>
      <section className="book-overview" aria-labelledby="book-title">
        <Cover book={book} eager />
        <div className="book-intro">
          <div className="book-intro-tags"><span className="genre-tag">{book.setting}</span><span>{book.status}</span></div>
          <h1 id="book-title">{book.title}</h1>
          <p className="book-intro-author">{book.author ? `${book.author} 著` : '作者未注明'}<span aria-hidden="true">·</span>共 {book.chapters.length} 章<span aria-hidden="true">·</span>{lengthLabel(book.characterCount)}</p>
          {book.line && <p className="book-intro-line">{book.line}</p>}
          <p className="book-intro-description">{book.description}</p>
          <div className="book-intro-actions">
            <Link className="button button-primary" to={action.to}><BookOpen size={19} aria-hidden="true" />{action.label}<ArrowRight size={16} aria-hidden="true" /></Link>
            <BookmarkButton book={book} />
            <ReadLaterButton book={book} />
          </div>
        </div>
      </section>
      <section className="chapter-section" aria-labelledby="chapters-title">
        <div className="section-heading">
          <div className="heading-icon"><BookOpen size={21} aria-hidden="true" /></div>
          <h2 id="chapters-title">章节目录</h2>
          <span className="chapter-count">共 {book.chapters.length} 章</span>
          <BookSearch key={book.id} book={book} />
        </div>
        <ol className="chapter-list">
          {book.chapters.map((chapter) => (
            <li key={chapter.number}>
              <Link to={chapterPath(book, chapter)}>
                <span className="chapter-number">第 {chapter.number} 章</span>
                <span className="chapter-title">{chapter.title}</span>
                <span className="chapter-details">
                  <span className="chapter-length">{lengthLabel(chapter.characterCount)}</span>
                  <ChapterProgress position={positions[book.id]?.[chapter.number]} />
                </span>
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
