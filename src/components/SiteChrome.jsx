import { useEffect, useState } from 'react'
import { Bookmark, BookOpen, Search, Settings, X } from 'lucide-react'
import { Link, NavLink, matchPath, useLocation, useNavigate } from 'react-router-dom'
import { adminPath } from '../admin/paths.js'

function Brand() {
  return (
    <Link className="brand" to="/" aria-label="卷间首页">
      <span className="brand-mark"><BookOpen size={21} strokeWidth={1.8} aria-hidden="true" /></span>
      <span>卷间<span className="brand-dot">.</span></span>
    </Link>
  )
}

function SearchForm() {
  const location = useLocation()
  const navigate = useNavigate()
  const query = new URLSearchParams(location.search).get('q') || ''
  const [value, setValue] = useState(query)

  useEffect(() => setValue(query), [query, location.pathname])

  function search(event) {
    event.preventDefault()
    const searchParams = new URLSearchParams(matchPath('/discover', location.pathname) ? location.search : '')
    const term = value.trim()
    if (term) searchParams.set('q', term)
    else searchParams.delete('q')
    navigate({ pathname: '/discover', search: searchParams.toString() })
  }

  return (
    <form className="search-field header-search" role="search" onSubmit={search}>
      <label className="sr-only" htmlFor="search-query">搜索书名、作者或题材</label>
      <button className="search-submit" type="submit" aria-label="搜索"><Search size={18} aria-hidden="true" /></button>
      <input id="search-query" type="search" enterKeyHint="search" placeholder="搜索书名、作者或题材" value={value} onChange={(event) => setValue(event.target.value)} />
      {value && (
        <button className="search-clear" type="button" aria-label="清空输入" onClick={() => setValue('')}>
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </form>
  )
}

export function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand />
        <nav className="primary-nav" aria-label="主导航">
          <NavLink to="/" end>发现</NavLink>
          <NavLink to="/discover">书库</NavLink>
        </nav>
        <SearchForm />
        <NavLink className="header-shelf" to="/shelf"><Bookmark size={18} aria-hidden="true" /><span>我的书架</span></NavLink>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Brand />
        <span className="footer-note">在故事里，慢一点。</span>
        <nav aria-label="页脚导航">
          <Link to="/discover"><BookOpen size={15} aria-hidden="true" />浏览书库</Link>
          <Link to="/shelf"><Bookmark size={15} aria-hidden="true" />我的书架</Link>
          <Link to={adminPath}><Settings size={15} aria-hidden="true" />站点管理</Link>
        </nav>
      </div>
    </footer>
  )
}
