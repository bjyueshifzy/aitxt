import { useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { usePageTitle } from '../page-title.js'
import { getPublishedChapter } from './catalog.js'
import { readChapterDraft, saveChapterDraft } from './chapter-draft-storage.js'
import { ChapterComparison, ChapterDraftPreview, previewParagraphs } from './ChapterDraftPreview.jsx'
import { adminWorkPath } from './paths.js'
import { AdminNotFound } from './PublishedWork.jsx'

function openDraft(bookId, chapter) {
  const published = { title: chapter.title, body: chapter.body, snapshot: null }
  try {
    return { saved: readChapterDraft(bookId, chapter.number) ?? published, problem: '' }
  } catch {
    return { saved: published, problem: '无法读取本地草稿，当前显示已发布的章节。' }
  }
}

function ChapterDraftEditor({ bookId, chapter }) {
  usePageTitle(`${chapter.title}草稿 · 站点管理`)
  const [initial] = useState(() => openDraft(bookId, chapter))
  const [saved, setSaved] = useState(initial.saved)
  const [title, setTitle] = useState(initial.saved.title)
  const [body, setBody] = useState(initial.saved.body)
  const [comparing, setComparing] = useState(false)
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState(initial.problem)
  const titleInput = useRef(null)
  const bodyInput = useRef(null)
  const paragraphs = previewParagraphs(body)
  const changed = title !== saved.title || body !== saved.body
  const status = changed ? '有未保存的更改' : saved.snapshot ? '已保存本地草稿' : ''

  function changeTitle(event) {
    setTitle(event.target.value)
    setErrors((previous) => ({ ...previous, title: '' }))
  }

  function changeBody(event) {
    setBody(event.target.value)
    setErrors((previous) => ({ ...previous, body: '' }))
  }

  function save(event) {
    event.preventDefault()
    const validation = { title: title.trim() ? '' : '请填写章标题。', body: paragraphs.length ? '' : '请填写章节正文。' }
    setErrors(validation)
    setProblem('')
    if (validation.title || validation.body) {
      (validation.title ? titleInput : bodyInput).current?.focus()
      return
    }

    try {
      const draft = saveChapterDraft(bookId, chapter.number, saved.snapshot, { title, body })
      if (draft) setSaved(draft)
      else setProblem('本地草稿已在其他页面更新。当前输入已保留，请先复制改动，再刷新加载最新草稿。')
    } catch {
      setProblem('无法保存本地草稿。请检查浏览器存储设置，当前输入已保留。')
    }
  }

  return (
    <>
      <Link className="admin-return admin-catalog-link" to={adminWorkPath(bookId)}><ArrowLeft size={16} aria-hidden="true" />返回章节目录</Link>
      <div className="admin-heading">
        <div><h1>编辑章节草稿</h1><p>《{chapter.bookTitle}》 · 第 {chapter.number} 章</p></div>
        <Link className="button button-secondary" to={chapter.readerPath}>查看已发布章节</Link>
      </div>
      <div className="admin-draft-mode" role="group" aria-label="草稿视图">
        <button className="button button-secondary" type="button" aria-pressed={!comparing} aria-controls="chapter-draft-view" onClick={() => setComparing(false)}>编辑与预览</button>
        <button className="button button-secondary" type="button" aria-pressed={comparing} aria-controls="chapter-draft-view" onClick={() => setComparing(true)}>对照已发布</button>
      </div>
      <div id="chapter-draft-view">
        {comparing ? <ChapterComparison chapter={chapter} title={title} paragraphs={paragraphs} hasUnsavedChanges={changed} /> : (
          <div className="admin-draft-grid">
            <section className="admin-draft-panel" aria-labelledby="chapter-draft-heading">
              <h2 id="chapter-draft-heading">本地草稿</h2>
              <p className="admin-draft-note">草稿仅保存在当前浏览器。</p>
              <form className="admin-draft-form" onSubmit={save} noValidate>
                <label htmlFor="chapter-draft-title">章标题</label>
                <input ref={titleInput} id="chapter-draft-title" value={title} required aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'chapter-draft-title-error' : undefined} onChange={changeTitle} />
                {errors.title && <p className="admin-draft-error" id="chapter-draft-title-error" role="alert">{errors.title}</p>}
                <label htmlFor="chapter-draft-body">章节正文</label>
                <textarea ref={bodyInput} id="chapter-draft-body" rows={12} value={body} required aria-invalid={Boolean(errors.body)} aria-describedby={errors.body ? 'chapter-draft-body-help chapter-draft-body-error' : 'chapter-draft-body-help'} onChange={changeBody} />
                <p className="admin-draft-note" id="chapter-draft-body-help">段落之间空一行。</p>
                {errors.body && <p className="admin-draft-error" id="chapter-draft-body-error" role="alert">{errors.body}</p>}
                <div className="admin-draft-actions">
                  <button className="button button-primary" type="submit">保存本地草稿</button>
                  <p className="admin-draft-note" role="status">{status}</p>
                </div>
                {problem && <p className="admin-draft-error" role="alert">{problem}</p>}
              </form>
            </section>
            <ChapterDraftPreview chapter={chapter} title={title} paragraphs={paragraphs} />
          </div>
        )}
      </div>
    </>
  )
}

export function ChapterDraft() {
  const { bookId, chapterNumber } = useParams()
  const chapter = getPublishedChapter(bookId, chapterNumber)
  return chapter ? <ChapterDraftEditor key={`${bookId}/${chapterNumber}`} bookId={bookId} chapter={chapter} /> : <AdminNotFound />
}
