import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { books } from '../src/data/catalog.js'
import { adminChapterDraftPath, adminPath, adminWorkPath } from '../src/admin/paths.js'

const output = new URL('../dist/', import.meta.url)
const shell = new URL('index.html', output)
const routes = ['discover', 'shelf', 'book/local', 'read/local', adminPath.slice(1)]

for (const book of books) {
  routes.push(`book/${book.id}`, adminWorkPath(book.id).slice(1))
  for (const chapter of book.chapters) {
    routes.push(`read/${book.id}/${chapter.number}`, adminChapterDraftPath(book.id, chapter.number).slice(1))
  }
}

for (const route of routes) {
  const directory = new URL(`${route}/`, output)
  await mkdir(directory, { recursive: true })
  await copyFile(shell, new URL('index.html', directory))
}

await copyFile(shell, new URL('404.html', output))
await writeFile(new URL('.nojekyll', output), '')
