const locks = new WeakMap<Document, { count: number; overflow: string; gutter: string }>()

export function lockDocumentScroll(document: Document) {
  const root = document.documentElement
  let lock = locks.get(document)
  if (!lock) {
    lock = { count: 0, overflow: root.style.overflowY, gutter: root.style.scrollbarGutter }
    locks.set(document, lock)
    if (root.scrollHeight > root.clientHeight) root.style.scrollbarGutter = 'stable'
    root.style.overflowY = 'hidden'
  }
  lock.count++

  return () => {
    if (--lock.count) return
    root.style.overflowY = lock.overflow
    root.style.scrollbarGutter = lock.gutter
    locks.delete(document)
  }
}
