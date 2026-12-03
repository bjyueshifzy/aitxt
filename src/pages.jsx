import { useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Compass, Search } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { BookGrid, Cover, GenreFilters, Spotlight } from './components/Discovery.jsx'
import { chapterPath, genres, getBook, matchingBooks } from './data/catalog.js'
import { RecentReading } from './Shelf.jsx'
import { BookmarkButton, ChapterProgress, readingAction } from './components/LibraryActions.jsx'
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
    </div>
  )
}

export function Discover() {
  usePageTitle('书库')
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || ''
  const requestedGenre = params.get('genre')
  const genre = genres.includes(requestedGenre) ? requestedGenre : ''
  const items = matchingBooks({ genre, query })

  function changeGenre(value) {
    const next = new URLSearchParams(params)
    if (value) next.set('genre', value)
    else next.delete('genre')
    setParams(next)
  }

  return (
    <div className="container interior-page">
      <header className="page-heading">
        <h1>书库</h1>
        <p>按题材浏览，或搜索你想读的作品。</p>
      </header>
      <GenreFilters current={genre} onChange={changeGenre} />
      <div className="result-summary">
        <p role="status">{query.trim() && <strong>“{query.trim()}” </strong>}共 {items.length} 部作品</p>
        {query.trim() && <Link className="text-link" to={genre ? `/discover?genre=${encodeURIComponent(genre)}` : '/discover'}>清除搜索</Link>}
      </div>
      {items.length > 0 ? <section aria-label="作品列表"><h2 className="sr-only">作品列表</h2><BookGrid items={items} /></section> : (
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
  const { bookId } = useParams()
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
      <Link className="back-link" to="/discover"><ArrowLeft size={17} aria-hidden="true" />返回书库</Link>
      <section className="book-overview" aria-labelledby="book-title">
        <Cover book={book} eager />
        <div className="book-intro">
          <div className="book-intro-tags"><span className="genre-tag">{book.setting}</span><span>{book.status}</span></div>
          <h1 id="book-title">{book.title}</h1>
          <p className="book-intro-author">{book.author} 著<span aria-hidden="true">·</span>共 {book.chapters.length} 章<span aria-hidden="true">·</span>{book.characterCount.toLocaleString('zh-CN')} 字</p>
          <p className="book-intro-line">{book.line}</p>
          <p className="book-intro-description">{book.description}</p>
          <div className="book-intro-actions">
            <Link className="button button-primary" to={action.to}><BookOpen size={19} aria-hidden="true" />{action.label}<ArrowRight size={16} aria-hidden="true" /></Link>
            <BookmarkButton book={book} />
          </div>
        </div>
      </section>
      <section className="chapter-section" aria-labelledby="chapters-title">
        <div className="section-heading">
          <div className="heading-icon"><BookOpen size={21} aria-hidden="true" /></div>
          <h2 id="chapters-title">章节目录</h2>
          <span className="chapter-count">共 {book.chapters.length} 章</span>
        </div>
        <ol className="chapter-list">
          {book.chapters.map((chapter) => (
            <li key={chapter.number}>
              <Link to={chapterPath(book, chapter)}>
                <span className="chapter-number">第 {chapter.number} 章</span>
                <span className="chapter-title">{chapter.title}</span>
                <ChapterProgress position={positions[book.id]?.[chapter.number]} />
                <ChevronRight size={18} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
