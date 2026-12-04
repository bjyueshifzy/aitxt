import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUp, BookOpen, ChevronLeft, ChevronRight, List, MapPinPlus, Type, X } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { BookmarkButton, ChapterProgress, StorageNotice } from './components/LibraryActions.jsx'
import { chapterPath, getBook } from './data/catalog.js'
import { useLibrary } from './library.jsx'
import { defaultPreferences, fontSizes, lineSpacings, themes } from './library-storage.js'
import { usePageTitle } from './page-title.js'
import { captureParagraphBookmark, findBookmarkedParagraph } from './paragraph-bookmarks.js'
import { useReaderPosition } from './reader-position.js'
import './reader.css'

function ReaderDialog({ dialog, title, children }) {
  return (
    <dialog
      className="reader-dialog"
      ref={dialog}
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current.close()
      }}
    >
      <div className="reader-dialog-content">
        <header className="reader-dialog-header">
          <h2>{title}</h2>
          <button className="icon-button" type="button" aria-label="关闭" onClick={() => dialog.current.close()}><X size={19} aria-hidden="true" /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

function ReaderSettings({ dialog, onRestart }) {
  const { preferences, changePreferences } = useLibrary()

  return (
    <ReaderDialog dialog={dialog} title="阅读设置">
      <fieldset className="reader-options">
        <legend>正文字号</legend>
        <div className="font-options">
          {fontSizes.map((size) => (
            <button type="button" key={size} aria-label={`字号 ${size}`} aria-pressed={preferences.fontSize === size} onClick={() => changePreferences({ fontSize: size })}>{size}</button>
          ))}
        </div>
      </fieldset>
      <fieldset className="reader-options">
        <legend>正文行距</legend>
        <div className="spacing-options">
          {lineSpacings.map((spacing) => (
            <button type="button" key={spacing.id} aria-pressed={preferences.lineSpacing === spacing.id} onClick={() => changePreferences({ lineSpacing: spacing.id })}>{spacing.name}</button>
          ))}
        </div>
      </fieldset>
      <fieldset className="reader-options">
        <legend>阅读背景</legend>
        <div className="theme-options">
          {themes.map((theme) => (
            <button className={`theme-option theme-${theme.id}`} type="button" key={theme.id} aria-pressed={preferences.theme === theme.id} onClick={() => changePreferences({ theme: theme.id })}>
              <span className="theme-sample" aria-hidden="true">卷</span>{theme.name}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="settings-actions">
        <button className="button button-secondary" type="button" onClick={() => changePreferences(defaultPreferences)}>恢复默认设置</button>
        <button className="button button-secondary" type="button" onClick={onRestart}><ArrowUp size={16} aria-hidden="true" />回到章首</button>
      </div>
    </ReaderDialog>
  )
}

function ReaderChapters({ book, chapter, dialog }) {
  const { positions } = useLibrary()
  return (
    <ReaderDialog dialog={dialog} title="章节目录">
      <p className="reader-dialog-subtitle">{book.title} · 共 {book.chapters.length} 章</p>
      <ol className="reader-chapter-list">
        {book.chapters.map((item) => (
          <li key={item.number}>
            <Link to={chapterPath(book, item)} aria-current={item.number === chapter.number ? 'page' : undefined} onClick={() => dialog.current.close()}>
              <span>第 {item.number} 章</span>
              <strong className="chapter-title">{item.title}</strong>
              <ChapterProgress position={positions[book.id]?.[item.number]} />
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
    </ReaderDialog>
  )
}

function ReaderContent({ book, chapter, bookmarkParagraph }) {
  const { preferences, addParagraphBookmark } = useLibrary()
  const directory = useRef(null)
  const settings = useRef(null)
  const body = useRef(null)
  const title = useRef(null)
  const [bookmarkMessage, setBookmarkMessage] = useState('')
  const lineHeight = lineSpacings.find((spacing) => spacing.id === preferences.lineSpacing).height
  const { progress, restart, currentParagraph } = useReaderPosition(book, chapter, body, `${preferences.fontSize}/${lineHeight}`, bookmarkParagraph)
  const previous = book.chapters[chapter.number - 2]
  const next = book.chapters[chapter.number]
  usePageTitle(`${chapter.title} · ${book.title}`)

  useEffect(() => {
    if (!bookmarkMessage) return
    const timer = window.setTimeout(() => setBookmarkMessage(''), 3500)
    return () => window.clearTimeout(timer)
  }, [bookmarkMessage])

  function saveBookmark() {
    const { id, value } = captureParagraphBookmark(book.id, chapter, currentParagraph())
    setBookmarkMessage(addParagraphBookmark(id, value) ? '已添加段落书签' : '此段落已有书签')
  }

  function restartChapter() {
    settings.current.close()
    restart()
    title.current.focus({ preventScroll: true })
  }

  return (
    <div className={`reader theme-${preferences.theme}${bookmarkParagraph === null ? '' : ' reader-bookmark-preview'}`} style={{ '--reader-font-size': `${preferences.fontSize}px`, '--reader-line-height': lineHeight }}>
      <a className="skip-link" href="#chapter-content">跳到章节正文</a>
      <header className="reader-toolbar">
        <div className="reader-toolbar-inner">
          <Link className="reader-back" to={`/book/${book.id}`}>
            <ArrowLeft size={19} aria-hidden="true" /><span>{book.title}</span>
          </Link>
          <div className="reader-tools" role="group" aria-label="阅读工具">
            <button className="reader-tool-button" type="button" onClick={() => directory.current.showModal()}><List size={21} aria-hidden="true" /><span>目录</span></button>
            <button className="reader-tool-button" type="button" aria-label="阅读设置" onClick={() => settings.current.showModal()}><Type size={20} aria-hidden="true" /><span>设置</span></button>
            <button className="reader-tool-button" type="button" aria-label="添加段落书签" title="添加段落书签" onClick={saveBookmark}><MapPinPlus size={20} aria-hidden="true" /><span>书签</span></button>
            <BookmarkButton book={book} compact />
          </div>
        </div>
        <progress value={progress} max="100" aria-label="本章阅读进度" />
        <p className="reader-bookmark-feedback" role="status">{bookmarkMessage}</p>
      </header>
      <main id="chapter-content" className="reader-main" tabIndex={-1}>
        <StorageNotice />
        {bookmarkParagraph === -1 && <p className="reader-bookmark-notice" role="status">无法定位书签段落，已打开章首。</p>}
        <article aria-labelledby="reader-title">
          <header className="reader-heading">
            <p className="reader-kicker">第 {chapter.number} 章 <span aria-hidden="true">/</span> 共 {book.chapters.length} 章</p>
            <h1 id="reader-title" ref={title} tabIndex={-1}>{chapter.title}</h1>
            <p className="reader-credit">{book.author} 著</p>
          </header>
          <div ref={body} className="reader-text">
            {chapter.paragraphs.map((paragraph, index) => <p key={index} tabIndex={index === bookmarkParagraph ? -1 : undefined}>{paragraph}</p>)}
          </div>
        </article>
        <footer className="reader-end">
          <div className="reader-end-label"><BookOpen size={15} aria-hidden="true" />{next ? '本章完' : '全书完'}</div>
          <nav className="reader-nav" aria-label="章节导航">
            {previous ? <Link className="button button-secondary" to={chapterPath(book, previous)}><ChevronLeft size={17} aria-hidden="true" />上一章</Link> : <button className="button button-secondary" type="button" disabled><ChevronLeft size={17} aria-hidden="true" />上一章</button>}
            <button className="button button-secondary reader-list-button" type="button" onClick={() => directory.current.showModal()}><List size={17} aria-hidden="true" />目录</button>
            {next ? <Link className="button button-primary" to={chapterPath(book, next)}>下一章<ChevronRight size={17} aria-hidden="true" /></Link> : <Link className="button button-primary" to={`/book/${book.id}`}>返回作品<ArrowRight size={17} aria-hidden="true" /></Link>}
          </nav>
        </footer>
      </main>
      <ReaderChapters book={book} chapter={chapter} dialog={directory} />
      <ReaderSettings dialog={settings} onRestart={restartChapter} />
    </div>
  )
}

function ReaderMissing({ book }) {
  usePageTitle('章节未找到')
  return (
    <main className="container missing-page" tabIndex={-1}>
      <div className="empty-icon"><BookOpen size={27} aria-hidden="true" /></div>
      <h1>这个章节找不到了</h1>
      <Link className="button button-primary" to={book ? `/book/${book.id}` : '/discover'}>{book ? '返回作品目录' : '返回书库'}<ArrowRight size={17} aria-hidden="true" /></Link>
    </main>
  )
}

export function Reader() {
  const { bookId, chapterNumber } = useParams()
  const [params] = useSearchParams()
  const book = getBook(bookId)
  const chapter = /^\d+$/.test(chapterNumber || '') && book?.chapters[Number(chapterNumber) - 1]
  if (!chapter) return <ReaderMissing book={book} />
  const bookmarkId = params.get('bookmark')
  const bookmarkParagraph = bookmarkId === null ? null : findBookmarkedParagraph(bookmarkId, book.id, chapter)
  const key = `${book.id}/${chapter.number}${bookmarkId === null ? '' : `?${bookmarkId}`}`
  return <ReaderContent key={key} book={book} chapter={chapter} bookmarkParagraph={bookmarkParagraph} />
}
