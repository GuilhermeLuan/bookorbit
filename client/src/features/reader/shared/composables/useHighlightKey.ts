const QUEUE_LIFETIME_MS = 4000

interface HighlightKeyOptions {
  isReady: () => boolean
  isSelecting: () => boolean
  highlight: () => void
}

/** Highlights the selection on `h`. Trackpad dragging can report the release after the key, so an early press waits for the selection. */
export function useHighlightKey({ isReady, isSelecting, highlight }: HighlightKeyOptions) {
  let queuedAt: number | null = null

  function handleKey(event: KeyboardEvent): boolean {
    if (event.key.toLowerCase() !== 'h' || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return false
    if (isReady()) highlight()
    else if (isSelecting()) queuedAt = Date.now()
    else return false
    event.preventDefault()
    return true
  }

  function flush() {
    if (queuedAt === null || !isReady()) return
    const expired = Date.now() - queuedAt > QUEUE_LIFETIME_MS
    queuedAt = null
    if (!expired) highlight()
  }

  function cancel() {
    queuedAt = null
  }

  return { handleKey, flush, cancel }
}
