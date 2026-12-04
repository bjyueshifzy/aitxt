export function previewParagraphs(body) {
  return body.split(/\r?\n[ \t]*\r?\n/).map((paragraph) => paragraph.trim()).filter(Boolean)
}

function ReadingSample({ chapter, title, paragraphs, heading: Title = 'h3' }) {
  return (
    <>
      <div className="admin-preview-heading">
        <p>第 {chapter.number} 章</p>
        <Title className="admin-preview-title">{title.trim() || '未填写标题'}</Title>
        <p>{chapter.author} 著</p>
      </div>
      {paragraphs.length ? <div className="reader-text">{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : <p className="admin-draft-note">填写正文后在此预览。</p>}
    </>
  )
}

export function ChapterDraftPreview({ chapter, title, paragraphs }) {
  return (
    <section className="admin-draft-panel admin-draft-preview" aria-labelledby="chapter-preview-heading">
      <h2 id="chapter-preview-heading">读者视角预览</h2>
      <ReadingSample chapter={chapter} title={title} paragraphs={paragraphs} />
    </section>
  )
}

export function ChapterComparison({ chapter, title, paragraphs, hasUnsavedChanges }) {
  const published = previewParagraphs(chapter.body)
  const titleChanged = title.trim() !== chapter.title.trim()
  const bodyChanged = published.length !== paragraphs.length || published.some((paragraph, index) => paragraph !== paragraphs[index])

  return (
    <section aria-labelledby="chapter-comparison-heading">
      <div className="admin-comparison-heading">
        <h2 id="chapter-comparison-heading">草稿与已发布章节</h2>
        <p role="status">标题{titleChanged ? '有改动' : '一致'}，正文{bodyChanged ? '有改动' : '一致'}。</p>
        {hasUnsavedChanges && <p>当前草稿包含未保存的更改。</p>}
      </div>
      <div className="admin-draft-grid">
        <section className="admin-draft-panel admin-draft-preview" aria-labelledby="comparison-published">
          <h3 id="comparison-published">已发布章节</h3>
          <ReadingSample chapter={chapter} title={chapter.title} paragraphs={published} heading="h4" />
        </section>
        <section className="admin-draft-panel admin-draft-preview" aria-labelledby="comparison-draft">
          <h3 id="comparison-draft">当前草稿</h3>
          <ReadingSample chapter={chapter} title={title} paragraphs={paragraphs} heading="h4" />
        </section>
      </div>
    </section>
  )
}
