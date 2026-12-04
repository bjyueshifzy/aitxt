import { stories } from './stories.js'
import { readLocalBooks } from '../local-books.js'

export const genres = ['奇幻', '言情', '科幻', '悬疑', '都市', '历史']

const catalog = [
  {
    id: 'letters-from-the-mist',
    title: '雾海来信',
    author: '白汀',
    genre: '奇幻',
    setting: '东方奇幻',
    status: '已完结',
    cover: 'mist',
    line: '山海有雾，故人有信。',
    description: '送信人沈照揣着一封寄往三十年前的信，踏进了一座地图上没有名字的海岛。在退潮前，他必须决定要让哪一段往事抵达。',
    theme: '#173b34',
  },
  {
    id: 'south-of-the-river',
    title: '江南慢',
    author: '许南枝',
    genre: '历史',
    setting: '架空历史',
    status: '已完结',
    cover: 'river',
    line: '一柄旧伞，半座江南。',
    description: '望水镇的修伞匠顾闻溪收到一柄等不到主人归还的旧伞。伞柄里藏着一张水路图，也藏着这座小镇封存多年的夏天。',
    theme: '#544226',
  },
  {
    id: 'the-last-orbit',
    title: '最后一条轨道',
    author: '闻昼',
    genre: '科幻',
    setting: '近未来科幻',
    status: '已完结',
    cover: 'orbit',
    line: '宇宙记得每一次告别。',
    description: '低轨维修员程泊发现，废弃卫星正在播放一段明天才会录下的语音。下一次日出前，她只有一次改变轨道的机会。',
    theme: '#182b4b',
  },
  {
    id: 'camellia-once-more',
    title: '又见山茶',
    author: '林微序',
    genre: '言情',
    setting: '现代言情',
    status: '已完结',
    cover: 'camellia',
    line: '花期很短，重逢很长。',
    description: '书籍修复师宋澄在一本没人认领的小说里发现一封旧信。信写给十年前的她，封口压着一朵来自故乡的山茶花。',
    theme: '#542c33',
  },
  {
    id: 'light-on-the-island',
    title: '在岛屿亮灯',
    author: '陈岛',
    genre: '都市',
    setting: '都市生活',
    status: '已完结',
    cover: 'island',
    line: '把生活还给自己的潮汐。',
    description: '在一线城市做了七年灯光师后，罗一回到海岛照看父亲留下的旧电影院。她以为要处理的是一套设备，直到岛上的孩子开始等一场电影。',
    theme: '#246266',
  },
  {
    id: 'platform-seven',
    title: '第七站台',
    author: '顾未迟',
    genre: '悬疑',
    setting: '悬疑推理',
    status: '已完结',
    cover: 'platform',
    line: '有人见过它，却没人到过。',
    description: '连续三天，同一个失踪者出现在没有开放的站台上。夜班调度员周眠决定查一遍当天的出站记录，发现应该离开的人还在等车。',
    theme: '#3b4559',
  },
]

export const books = catalog.map((book) => {
  const story = stories[book.id]
  const chapters = story.map((chapter, index) => ({
    ...chapter,
    number: index + 1,
    characterCount: countCharacters(chapter.paragraphs),
  }))
  return {
    ...book,
    characterCount: chapters.reduce((total, chapter) => total + chapter.characterCount, 0),
    chapters,
  }
})

export function countCharacters(paragraphs) {
  return paragraphs.join('').replace(/[^\p{L}\p{N}]/gu, '').length
}

export function lengthLabel(count) {
  return `${count.toLocaleString('zh-CN')} 字`
}

export function readableBooks() {
  return [...books, ...readLocalBooks()]
}

export function getBook(id) {
  return (id?.startsWith('local-') ? readLocalBooks() : books).find((book) => book.id === id)
}

export function bookPath(id) {
  return id.startsWith('local-') ? `/book/local?book=${id}` : `/book/${id}`
}

export function chapterPath(book, chapter, parameters) {
  const query = new URLSearchParams(parameters)
  if (book.id.startsWith('local-')) {
    query.set('book', book.id)
    query.set('chapter', chapter.number)
    return `/read/local?${query}`
  }
  const path = `/read/${book.id}/${chapter.number}`
  return query.size ? `${path}?${query}` : path
}

export function matchingBooks({ genre, query = '', catalog = books } = {}) {
  const terms = query.trim().toLocaleLowerCase('zh-CN').split(/\s+/).filter(Boolean)

  return catalog.filter((book) => {
    if (genre && book.genre !== genre) return false
    const searchableText = [book.title, book.author, book.genre, book.setting, book.line, book.description]
      .join(' ')
      .toLocaleLowerCase('zh-CN')
    return terms.every((term) => searchableText.includes(term))
  })
}
