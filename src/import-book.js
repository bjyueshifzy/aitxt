import { unzipSync } from 'fflate'
import { countCharacters } from './data/catalog.js'

const fileLimit = 2 * 1024 * 1024
const archiveLimit = 8 * 1024 * 1024
const archiveOrigin = 'https://epub.invalid'
const cleanText = (value) => value?.trim() ?? ''

function decodeText(bytes, encodings = ['utf-8']) {
  const bom = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : null
  for (const encoding of bom ? [bom] : encodings) {
    try {
      return new TextDecoder(encoding, { fatal: true }).decode(bytes)
    } catch {
      // The next supported encoding handles legacy plain-text files.
    }
  }
  throw new Error('无法读取文本编码。')
}

function splitText(source) {
  const chapters = []
  let current = { title: '正文', paragraphs: [] }
  for (const raw of source.split(/\r\n?|\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (/^第[零〇一二三四五六七八九十百千万两\d]+[章节回卷](?:\s|[：:、·]|$)/u.test(line)) {
      if (current.paragraphs.length) chapters.push(current)
      current = { title: line, paragraphs: [] }
    } else {
      current.paragraphs.push(line)
    }
  }
  if (current.paragraphs.length) chapters.push(current)
  return chapters
}

function xml(source) {
  if (/<!ENTITY\s/i.test(source)) throw new Error('EPUB 包含无法读取的 XML 实体定义。')
  const document = new DOMParser().parseFromString(source, 'application/xml')
  if (document.getElementsByTagName('parsererror').length) throw new Error('EPUB 的目录或章节格式无效。')
  return document
}

function archivePath(href, from = '') {
  if (!href) throw new Error('EPUB 的资源路径缺失。')
  let url
  try {
    url = new URL(href, `${archiveOrigin}/${from}`)
    if (url.origin !== archiveOrigin || url.username || url.password) throw new Error()
    return decodeURIComponent(url.pathname.slice(1))
  } catch {
    throw new Error('EPUB 引用了无法读取的资源。')
  }
}

function decodeEpub(bytes) {
  let total = 0
  let files = 0
  let archive
  try {
    archive = unzipSync(bytes, { filter(file) {
      total += file.originalSize
      if (total > archiveLimit || ++files > 512) throw new Error()
      return !file.name.endsWith('/')
    } })
  } catch {
    throw new Error('EPUB 压缩包损坏或解压后超过限制。')
  }

  function read(path) {
    if (!Object.hasOwn(archive, path)) throw new Error('EPUB 缺少目录或章节文件。')
    return decodeText(archive[path])
  }

  const container = xml(read('META-INF/container.xml'))
  const packagePath = archivePath(container.getElementsByTagNameNS('*', 'rootfile')[0]?.getAttribute('full-path'))
  const manifest = xml(read(packagePath))
  const get = (tag) => [...manifest.getElementsByTagNameNS('*', tag)]
  const items = new Map(get('item').map((item) => [item.getAttribute('id'), item]))
  const chapters = []
  for (const reference of get('itemref')) {
    const item = items.get(reference.getAttribute('idref'))
    if (!item) throw new Error('EPUB 目录包含缺失的章节。')
    if (!['application/xhtml+xml', 'text/html'].includes(item.getAttribute('media-type'))) continue
    const path = archivePath(item.getAttribute('href'), packagePath)
    const content = xml(read(path))
    const body = content.getElementsByTagNameNS('*', 'body')[0]
    if (!body) continue
    for (const node of body.querySelectorAll('script, style, svg, iframe, audio, video, object, template')) node.remove()
    const heading = body.querySelector('h1, h2, h3')
    const title = cleanText(heading?.textContent) || cleanText(content.getElementsByTagNameNS('*', 'title')[0]?.textContent) || `第 ${chapters.length + 1} 章`
    const blocks = [...body.querySelectorAll('p, li, blockquote, pre, h1, h2, h3, h4, h5, h6')]
    const paragraphs = blocks.filter((block) => block !== heading && !block.querySelector('p, li, blockquote, pre')).map((block) => cleanText(block.textContent)).filter(Boolean)
    if (!blocks.length && cleanText(body.textContent)) paragraphs.push(cleanText(body.textContent))
    if (paragraphs.length) chapters.push({ title, paragraphs })
  }
  return { title: cleanText(get('title')[0]?.textContent), author: cleanText(get('creator')[0]?.textContent), chapters }
}

export async function importBook(file) {
  if (!file || file.size < 1 || file.size > fileLimit) throw new Error('请选择不超过 2 MiB 的 TXT 或 EPUB 文件。')
  const format = file.name.match(/\.(txt|epub)$/i)?.[1].toLowerCase()
  if (!format) throw new Error('请选择 TXT 或 EPUB 文件。')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const content = format === 'txt' ? { chapters: splitText(decodeText(bytes, ['utf-8', 'gb18030'])) } : decodeEpub(bytes)
  if (!content.chapters.length) throw new Error('文件没有可阅读的文字章节。')
  if (content.chapters.length > 500) throw new Error('文件超过 500 章，可分卷后重新导入。')
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const id = 'local-' + Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
  const chapters = content.chapters.map((chapter, index) => ({
    ...chapter,
    number: index + 1,
    characterCount: countCharacters(chapter.paragraphs),
  }))
  return {
    id,
    title: (content.title || file.name.replace(/\.[^.]+$/, '') || '导入作品').slice(0, 120),
    author: (content.author ?? '').slice(0, 80),
    genre: '本机书籍',
    setting: format.toUpperCase(),
    status: '本机导入',
    theme: '#28483d',
    description: '保存在此浏览器的导入作品。',
    characterCount: chapters.reduce((total, chapter) => total + chapter.characterCount, 0),
    chapters,
  }
}
