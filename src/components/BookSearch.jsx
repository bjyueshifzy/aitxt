import { useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { searchBookText } from '../book-search.js'
import { ReaderDialog } from './ReaderDialog.jsx'

export function BookSearch({ book, compact = false, initialQuery = '' }) {
  const dialog = useRef(null)
  const input = useRef(null)
  const [value, setValue] = useState(initialQuery)
  const [query, setQuery] = useState(initialQuery)
  const results = useMemo(() => searchBookText(book, query), [book, query])

  function open() {
    dialog.current.showModal()
    input.current.focus({ preventScroll: true })
  }

  function search(event) {
    event.preventDefault()
    const term = value.trim()
    setQuery(term)
    if (!term) input.current.focus()
  }

  return (
    <>
      <button className={compact ? 'reader-tool-button' : 'button button-secondary'} type="button" aria-label="搜索本书正文" title="搜索本书正文" onClick={open}>
        <Search size={18} aria-hidden="true" /><span>搜索本书正文</span>
      </button>
      <ReaderDialog dialog={dialog} title="搜索本书正文">
        <p className="reader-dialog-subtitle">《{book.title}》</p>
        <form className="book-search-form" role="search" aria-label="本书正文" onSubmit={search}>
          <input ref={input} type="search" aria-label="正文关键词" placeholder="输入台词、人名或地名" value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            dialog.current.close()
          }} />
          <button className="button button-primary" type="submit">搜索</button>
        </form>
        <p className="book-search-summary" role="status">
          {query && (results.length ? `找到 ${results.length} 个匹配段落` : '没有找到匹配段落。')}
        </p>
        {results.length > 0 && (
          <ol className="book-search-results" aria-label="正文搜索结果">
            {results.map((result) => (
              <li key={result.id}>
                <Link to={result.to} state={{ bookSearch: query }} onClick={() => dialog.current.close()}>
                  <strong>第 {result.chapter.number} 章 · {result.chapter.title}</strong>
                  <span>{result.prefix}<mark>{result.match}</mark>{result.suffix}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </ReaderDialog>
    </>
  )
}
