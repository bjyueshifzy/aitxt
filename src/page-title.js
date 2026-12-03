import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · 卷间` : '卷间 · 在故事里，慢一点'
  }, [title])
}
