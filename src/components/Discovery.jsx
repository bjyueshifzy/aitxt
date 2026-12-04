import { useState } from 'react'
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers3,
  Mountain,
  ScrollText,
  Search,
  Sparkles,
  Telescope,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { books, bookPath, genres, lengthLabel } from '../data/catalog.js'
import { useLibrary } from '../library.jsx'
import { readingAction } from './LibraryActions.jsx'

const genreIcons = {
  奇幻: Mountain,
  言情: Heart,
  科幻: Telescope,
  悬疑: Search,
  都市: Building2,
  历史: ScrollText,
}

export function GenreFilters({ current, onChange }) {
  return (
    <div className="genre-list" role="group" aria-label="按题材筛选">
      <button className="genre-pill" type="button" aria-pressed={!current} onClick={() => onChange('')}>
        <Layers3 size={17} aria-hidden="true" />全部小说
      </button>
      {genres.map((genre) => {
        const Icon = genreIcons[genre]
        return (
          <button key={genre} className="genre-pill" type="button" aria-pressed={current === genre} onClick={() => onChange(genre)}>
            <Icon size={17} aria-hidden="true" />{genre}
          </button>
        )
      })}
    </div>
  )
}

const artDirectory = `${import.meta.env.BASE_URL}art/`

export function Cover({ book, compact = false, eager = false }) {
  const path = `${artDirectory}${book.cover}`
  const sizes = compact ? '64px' : eager
    ? '(max-width: 680px) 123px, 191px'
    : '(max-width: 680px) calc(33.33vw - 17px), (max-width: 960px) calc(25vw - 27.5px), 186px'

  return (
    <div className={compact ? 'cover cover-compact' : 'cover'} style={{ backgroundColor: book.theme }} aria-hidden="true">
      {book.cover ? <img
        src={`${path}.webp`}
        srcSet={`${path}-small.webp 236w, ${path}.webp 412w`}
        sizes={sizes}
        alt=""
        width="412"
        height="621"
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      /> : <BookOpen className="cover-local-icon" size={compact ? 20 : 40} />}
      {!compact && (
        <div className="cover-type">
          <span className="cover-title">{book.title}</span>
          {book.author && <span className="cover-author">{book.author} 著</span>}
        </div>
      )}
    </div>
  )
}

export function BookCard({ book, note }) {
  return (
    <article className="book-card">
      <Link className="book-card-link" to={bookPath(book.id)}>
        <Cover book={book} />
        <h3>{book.title}</h3>
        <div className="book-card-meta">
          <span>{book.author}</span><span className="genre-tag">{book.genre}</span>
        </div>
        <p className="book-card-length">{lengthLabel(book.characterCount)}</p>
        {note && <p className="book-card-note">{note}</p>}
      </Link>
    </article>
  )
}

export function BookGrid({ items, notes }) {
  return <div className="book-grid">{items.map((book) => <BookCard key={book.id} book={book} note={notes?.[book.id]} />)}</div>
}

const spotlight = [
  { book: books[0], artwork: `${artDirectory}mist-hero.webp`, mobileArtwork: `${artDirectory}mist-hero-mobile.webp` },
  { book: books[1], artwork: `${artDirectory}river.webp` },
  { book: books[2], artwork: `${artDirectory}orbit.webp` },
]

export function Spotlight() {
  const [slide, setSlide] = useState(0)
  const { book, artwork, mobileArtwork } = spotlight[slide]
  const { history } = useLibrary()
  const action = readingAction(book, history[book.id])

  function move(direction) {
    setSlide((index) => (index + direction + spotlight.length) % spotlight.length)
  }

  return (
    <section className={`spotlight spotlight-${book.cover}`} aria-label="精选推荐" aria-roledescription="轮播">
      <div className="spotlight-art" aria-hidden="true">
        <picture>
          {mobileArtwork && <source media="(max-width: 680px)" srcSet={mobileArtwork} />}
          <img src={artwork} alt="" fetchPriority={slide === 0 ? 'high' : 'auto'} />
        </picture>
      </div>
      <div className="spotlight-content">
        <div className="spotlight-overline"><Sparkles size={15} aria-hidden="true" />卷间精选</div>
        <div aria-live="polite">
          <h1>{book.title}</h1>
          <p className="spotlight-metadata">{book.author}<span aria-hidden="true">·</span>{book.setting}<span aria-hidden="true">·</span>{book.status}</p>
          <p className="spotlight-description">{book.description}</p>
        </div>
        <div className="spotlight-links">
          <Link className="button spotlight-primary" to={action.to}><BookOpen size={19} aria-hidden="true" />{action.label}<ArrowRight size={17} aria-hidden="true" /></Link>
          <Link className="spotlight-details" to={`/book/${book.id}`}>作品详情<ArrowDownRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
      <div className="spotlight-controls">
        <div className="spotlight-dots" role="group" aria-label="选择推荐小说">
          {spotlight.map(({ book: item }, index) => (
            <button key={item.id} className="spotlight-dot" type="button" aria-label={item.title} aria-pressed={index === slide} onClick={() => setSlide(index)} />
          ))}
        </div>
        <div className="spotlight-arrows" role="group" aria-label="切换精选推荐">
          <button type="button" aria-label="上一部推荐" onClick={() => move(-1)}><ChevronLeft size={19} aria-hidden="true" /></button>
          <button type="button" aria-label="下一部推荐" onClick={() => move(1)}><ChevronRight size={19} aria-hidden="true" /></button>
        </div>
      </div>
    </section>
  )
}
