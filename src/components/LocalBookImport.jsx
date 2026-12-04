import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { bookPath, lengthLabel } from '../data/catalog.js'
import { addLocalBook, localBooksKey, readLocalBooks, removeLocalBook } from '../local-books.js'

export function LocalBookImport() {
  const [books, setBooks] = useState(readLocalBooks)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [removal, setRemoval] = useState(null)
  const input = useRef(null)
  const dialog = useRef(null)
  const chooseButton = useRef(null)
  const trigger = useRef(null)

  useEffect(() => {
    const refresh = (event) => {
      if (event.type === localBooksKey || event.key === null || event.key === localBooksKey) setBooks(readLocalBooks())
    }
    window.addEventListener('storage', refresh)
    window.addEventListener(localBooksKey, refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener(localBooksKey, refresh)
    }
  }, [])

  async function choose(event) {
    const file = event.currentTarget.files[0]
    event.currentTarget.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const { importBook } = await import('../import-book.js')
      const book = await importBook(file)
      const saved = await addLocalBook(book)
      setBooks(saved)
      setMessage(`《${saved.find(({ id }) => id === book.id).title}》已在本机书库。`)
    } catch (reason) {
      setError(reason.message)
    } finally {
      setBusy(false)
      chooseButton.current?.focus()
    }
  }

  function askToRemove(book, button) {
    trigger.current = button
    setRemoval(book)
    dialog.current.showModal()
  }

  async function remove() {
    setBusy(true)
    setError('')
    try {
      setBooks(await removeLocalBook(removal.id))
      setMessage(`已移除《${removal.title}》。`)
      dialog.current.close()
    } catch (reason) {
      dialog.current.close()
      setError(reason.message)
    } finally {
      setBusy(false)
    }
  }

  function finishRemoval() {
    setRemoval(null)
    const button = trigger.current?.isConnected ? trigger.current : chooseButton.current
    button?.focus()
    trigger.current = null
  }

  return (
    <section className="shelf-backup local-library" aria-labelledby="local-books-title">
      <div className="shelf-backup-row">
        <div>
          <h2 id="local-books-title">本机导入</h2>
          <p>支持 2 MiB 以内的 TXT 或 EPUB。正文保存在此浏览器。</p>
        </div>
        <button className="button button-secondary" ref={chooseButton} type="button" aria-disabled={busy} onClick={() => { if (!busy) input.current.click() }}>导入 TXT／EPUB</button>
        <input hidden type="file" accept=".txt,.epub,text/plain,application/epub+zip" ref={input} onChange={choose} />
      </div>
      {(busy || message) && <p className="backup-message" role="status">{busy ? '正在处理文件…' : message}</p>}
      {error && <p role="alert" className="local-import-error">{error}</p>}
      {books.length > 0 && (
        <ul className="local-book-list">
          {books.map((book) => (
            <li key={book.id}>
              <div className="local-book-title">
                <Link className="text-link" to={bookPath(book.id)}>{book.title}</Link>
                <p>{book.setting} · {book.chapters.length} 章 · {lengthLabel(book.characterCount)}</p>
              </div>
              <button className="button button-secondary" type="button" aria-label={`移除本机作品《${book.title}》`} onClick={(event) => askToRemove(book, event.currentTarget)}>移除</button>
            </li>
          ))}
        </ul>
      )}
      <dialog className="shelf-dialog" ref={dialog} aria-labelledby="local-remove-title" aria-describedby="local-remove-description" onClose={finishRemoval}>
        <h2 id="local-remove-title">移除本机作品？</h2>
        <p id="local-remove-description">{removal && `将从此浏览器移除《${removal.title}》。原始文件仍在你的设备上。`}</p>
        <div className="shelf-dialog-actions">
          <button className="button button-secondary" type="button" onClick={() => dialog.current.close()}>取消</button>
          <button className="button button-danger" type="button" disabled={!removal || busy} onClick={remove}>确认移除作品</button>
        </div>
      </dialog>
    </section>
  )
}
