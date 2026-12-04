import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, Search, X } from 'lucide-react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { usePageTitle } from '../page-title.js'
import { listPublishedWorks } from './catalog.js'
import { adminWorkPath } from './paths.js'
import { AdminNotFound, PublishedWork } from './PublishedWork.jsx'
import { ChapterDraft } from './ChapterDraft.jsx'
import './admin.css'

const works = listPublishedWorks()
const chapterCount = works.reduce((total, work) => total + work.chapterCount, 0)

function PublishedCatalog({ query, setQuery }) {
  usePageTitle('站点管理')
  const search = useRef(null)
  const term = query.trim().toLocaleLowerCase('zh-CN')
  const results = works.filter(({ title, author, id }) => [title, author, id].some((text) => text.toLocaleLowerCase('zh-CN').includes(term)))

  function clearSearch() {
    setQuery('')
    search.current?.focus()
  }

  return (
    <>
      <div className="admin-heading">
        <div>
          <h1>已发布作品</h1>
          <p>核对线上书目及章节数量。内容更新经仓库提交发布。</p>
        </div>
        <dl className="admin-totals">
          <div><dt>作品</dt><dd>{works.length}</dd></div>
          <div><dt>章节</dt><dd>{chapterCount}</dd></div>
        </dl>
      </div>
      <section className="admin-catalog" aria-labelledby="admin-catalog-title">
        <header className="admin-catalog-header">
          <div>
            <h2 id="admin-catalog-title">作品目录</h2>
            <p role="status">{term ? `找到 ${results.length} 部作品` : `共 ${works.length} 部作品`}</p>
          </div>
          <div className="search-field admin-search" role="search" aria-label="筛选作品目录">
            <Search className="search-icon" size={18} aria-hidden="true" />
            <label className="sr-only" htmlFor="admin-search">搜索书名、作者或作品标识</label>
            <input id="admin-search" ref={search} type="search" value={query} placeholder="书名、作者或作品标识" onChange={(event) => setQuery(event.target.value)} />
            {query && <button className="search-clear" type="button" aria-label="清除作品筛选" onClick={clearSearch}><X size={17} aria-hidden="true" /></button>}
          </div>
        </header>
        {results.length ? (
          <table className="admin-table" aria-labelledby="admin-catalog-title">
            <thead><tr><th scope="col">作品</th><th scope="col">题材</th><th scope="col">章节</th><th scope="col">状态</th></tr></thead>
            <tbody>
              {results.map((work) => (
                <tr key={work.id}>
                  <th scope="row"><Link to={`/book/${work.id}`}>{work.title}</Link><span>{work.author}</span></th>
                  <td>{work.genre}</td>
                  <td className="admin-number"><Link className="admin-chapter-link" to={adminWorkPath(work.id)} aria-label={`查看《${work.title}》的 ${work.chapterCount} 章`}>{work.chapterCount} 章</Link></td>
                  <td>{work.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="admin-empty">没有匹配的作品。可以清除筛选查看全部。</p>}
      </section>
    </>
  )
}

export default function AdminApp() {
  const [query, setQuery] = useState('')
  const { pathname } = useLocation()
  const main = useRef(null)

  useLayoutEffect(() => main.current?.focus({ preventScroll: true }), [pathname])

  return (
    <div className="admin-app">
      <a className="skip-link" href="#admin-main">跳到管理内容</a>
      <header className="admin-header">
        <div className="admin-container admin-header-inner">
          <span className="admin-brand">卷间<span>站点管理</span></span>
          <Link className="admin-return" to="/"><ArrowLeft size={16} aria-hidden="true" />返回阅读站</Link>
        </div>
      </header>
      <main id="admin-main" className="admin-container admin-main" ref={main} tabIndex={-1}>
        <Routes>
          <Route index element={<PublishedCatalog query={query} setQuery={setQuery} />} />
          <Route path="works/:bookId" element={<PublishedWork />} />
          <Route path="works/:bookId/chapters/:chapterNumber/draft" element={<ChapterDraft />} />
          <Route path="*" element={<AdminNotFound />} />
        </Routes>
      </main>
    </div>
  )
}
