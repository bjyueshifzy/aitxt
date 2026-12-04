export const adminPath = '/admin'
export const adminWorkPath = (id) => `${adminPath}/works/${id}`
export const adminChapterDraftPath = (id, number) => `${adminWorkPath(id)}/chapters/${number}/draft`
