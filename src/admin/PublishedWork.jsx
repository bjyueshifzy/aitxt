import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { usePageTitle } from '../page-title.js'
import { getPublishedWork } from './catalog.js'
import { adminChapterDraftPath, adminPath } from './paths.js'

function CatalogLink() {
  return <Link className="admin-return admin-catalog-link" to={adminPath}><ArrowLeft size={16} aria-hidden="true" />返回作品目录</Link>
}

function MissingAdminPage({ title }) {
  usePageTitle(title)
  return <><CatalogLink /><div className="admin-heading"><h1>{title}</h1></div></>
}

export function AdminNotFound() {
  return <MissingAdminPage title="找不到这个管理页面" />
}

function PublishedChapters({ work }) {
  usePageTitle(`${work.title} · 站点管理`)
  return (
    <>
      <CatalogLink />
      <div className="admin-heading">
        <div>
          <h1>{work.title}</h1>
          <p>{work.author} · {work.genre} · {work.status}</p>
        </div>
        <Link className="button button-secondary" to={`/book/${work.id}`}>查看前台作品</Link>
      </div>
      <section className="admin-catalog" aria-labelledby="published-chapters-title">
        <header className="admin-catalog-header">
          <div><h2 id="published-chapters-title">已发布章节</h2><p>共 {work.chapterCount} 章</p></div>
        </header>
        {work.chapters.length ? (
          <table className="admin-table" aria-labelledby="published-chapters-title">
            <thead><tr><th scope="col">章号</th><th scope="col">标题</th><th scope="col">操作</th></tr></thead>
            <tbody>
              {work.chapters.map((chapter) => (
                <tr key={chapter.number}>
                  <td className="admin-number">{chapter.number}</td>
                  <th scope="row">{chapter.title}</th>
                  <td><div className="admin-chapter-actions">
                    <Link className="admin-chapter-link" to={chapter.readerPath} aria-label={`查看前台章节「${chapter.title}」`}>查看前台章节</Link>
                    <Link className="admin-chapter-link" to={adminChapterDraftPath(work.id, chapter.number)} aria-label={`编辑草稿「${chapter.title}」`}>编辑草稿</Link>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="admin-empty">这部作品还没有已发布章节。</p>}
      </section>
    </>
  )
}

export function PublishedWork() {
  const { bookId } = useParams()
  const work = getPublishedWork(bookId)
  return work ? <PublishedChapters work={work} /> : <MissingAdminPage title="找不到这部作品" />
}
