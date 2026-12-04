const prefix = 'juanjian.admin.drafts.v1.'

export function readChapterDraft(id, number) {
  const snapshot = localStorage.getItem(`${prefix}${id}.${number}`)
  if (snapshot === null) return null
  const draft = JSON.parse(snapshot)
  if (typeof draft?.title !== 'string' || !draft.title.trim() || typeof draft.body !== 'string' || !draft.body.trim()) {
    throw new Error('Invalid chapter draft')
  }
  return { title: draft.title, body: draft.body, snapshot }
}

export function saveChapterDraft(id, number, expectedSnapshot, { title, body }) {
  const key = `${prefix}${id}.${number}`
  if (localStorage.getItem(key) !== expectedSnapshot) return null
  const snapshot = JSON.stringify({ title, body })
  localStorage.setItem(key, snapshot)
  return { title, body, snapshot }
}
