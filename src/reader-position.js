import { useLayoutEffect, useRef, useState } from 'react'
import { useLibrary } from './library.jsx'
import { clamp } from './library-storage.js'

const startingPosition = { paragraph: 0, offset: 0, percent: 0 }

function scrollRange() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
}

function viewportAnchor() {
  return Math.min(210, window.innerHeight * 0.34)
}

function paragraphBounds(paragraphs, index) {
  const bounds = paragraphs[index].getBoundingClientRect()
  const next = paragraphs[index + 1]
  return { top: bounds.top, height: next ? next.getBoundingClientRect().top - bounds.top : bounds.height }
}

function measurePosition(body) {
  const range = scrollRange()
  const y = clamp(window.scrollY, 0, range)
  if (y <= 1) return startingPosition

  const paragraphs = body.children
  if (range - y <= 1) return { paragraph: paragraphs.length - 1, offset: 1, percent: 100 }

  const anchor = viewportAnchor()
  let paragraph = 0

  while (paragraph < paragraphs.length - 1 && paragraphs[paragraph + 1].getBoundingClientRect().top <= anchor) {
    paragraph += 1
  }

  const bounds = paragraphBounds(paragraphs, paragraph)
  return { paragraph, offset: clamp((anchor - bounds.top) / bounds.height), percent: 100 * y / range }
}

function restorePosition(body, position) {
  if (position.percent === 0) {
    window.scrollTo(0, 0)
    return
  }

  if (position.percent === 100) {
    window.scrollTo(0, scrollRange())
    return
  }

  const paragraphs = body.children
  const bounds = paragraphBounds(paragraphs, position.paragraph)
  const range = scrollRange()
  const beforeText = position.paragraph === 0 && position.offset === 0
  const afterText = position.paragraph === paragraphs.length - 1 && position.offset === 1
  const y = beforeText || afterText
    ? range * position.percent / 100
    : window.scrollY + bounds.top + bounds.height * position.offset - viewportAnchor()
  window.scrollTo(0, clamp(y, 0, range))
}

function restoreVisiblePosition(body, position, targetParagraph) {
  if (targetParagraph === null) {
    restorePosition(body, position)
    return
  }

  const paragraph = body.children[targetParagraph]
  const y = paragraph ? window.scrollY + paragraph.getBoundingClientRect().top - viewportAnchor() : 0
  window.scrollTo(0, clamp(y, 0, scrollRange()))
}

export function useReaderPosition(book, chapter, body, layout, targetParagraph) {
  const { positions, savePosition } = useLibrary()
  const initial = useRef(positions[book.id]?.[chapter.number] ?? startingPosition)
  const latest = useRef(initial.current)
  const pending = useRef(null)
  const previousLayout = useRef(layout)
  const previewParagraph = useRef(targetParagraph)
  const programmaticScrollY = useRef(null)
  const [progress, setProgress] = useState(Math.floor(initial.current.percent))

  useLayoutEffect(() => {
    const readingBody = body.current
    restoreVisiblePosition(readingBody, initial.current, targetParagraph)
    if (targetParagraph === null) {
      const { paragraph, offset, percent } = initial.current
      savePosition(book.id, chapter.number, { paragraph, offset, percent })
    } else {
      readingBody.children[targetParagraph]?.focus({ preventScroll: true })
      programmaticScrollY.current = window.scrollY
    }
    setProgress(Math.floor(measurePosition(readingBody).percent))

    let timer = 0
    let viewportWidth = window.innerWidth
    let viewportHeight = window.innerHeight

    function flush() {
      window.clearTimeout(timer)
      timer = 0
      if (!pending.current) return
      savePosition(book.id, chapter.number, pending.current)
      pending.current = null
    }

    function onResize() {
      const width = window.innerWidth
      const height = window.innerHeight
      const reflow = width !== viewportWidth || (previewParagraph.current !== null && height !== viewportHeight)
      viewportWidth = width
      viewportHeight = height
      if (!reflow) return false

      restoreVisiblePosition(readingBody, latest.current, previewParagraph.current)
      programmaticScrollY.current = window.scrollY
      setProgress(Math.floor(measurePosition(readingBody).percent))
      return true
    }

    function onScroll() {
      // Opening a passage and reflowing the page both move the viewport programmatically.
      if (onResize() || window.scrollY === programmaticScrollY.current) return
      programmaticScrollY.current = null
      previewParagraph.current = null
      pending.current = { ...measurePosition(readingBody), updatedAt: Date.now() }
      latest.current = pending.current
      setProgress(Math.floor(pending.current.percent))
      if (!timer) timer = window.setTimeout(flush, 320)
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') flush()
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      flush()
    }
  }, [body, book.id, chapter.number, targetParagraph, savePosition])

  useLayoutEffect(() => {
    if (previousLayout.current === layout) return
    previousLayout.current = layout
    restoreVisiblePosition(body.current, latest.current, previewParagraph.current)
    programmaticScrollY.current = window.scrollY
    setProgress(Math.floor(measurePosition(body.current).percent))
  }, [body, layout])

  function restart() {
    window.scrollTo(0, 0)
    programmaticScrollY.current = window.scrollY
    pending.current = null
    latest.current = startingPosition
    setProgress(0)
    if (previewParagraph.current === null) savePosition(book.id, chapter.number, startingPosition)
    else previewParagraph.current = -1
  }

  function currentParagraph() {
    const paragraph = previewParagraph.current
    return paragraph !== null && paragraph >= 0 ? paragraph : measurePosition(body.current).paragraph
  }

  return { progress, restart, currentParagraph }
}
