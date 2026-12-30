import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useHighlightKey } from '../useHighlightKey'

function setup() {
  const state = { ready: false, selecting: false }
  const highlight = vi.fn<() => void>()
  const key = useHighlightKey({ isReady: () => state.ready, isSelecting: () => state.selecting, highlight })
  function press(init: KeyboardEventInit = {}) {
    const event = new KeyboardEvent('keydown', { key: 'h', cancelable: true, ...init })
    return { handled: key.handleKey(event), event }
  }
  return { state, highlight, key, press }
}

describe('useHighlightKey', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it.each(['h', 'H'])('highlights a ready selection on %s', (letter) => {
    const { state, highlight, press } = setup()
    state.ready = true

    const { handled, event } = press({ key: letter })

    expect(handled).toBe(true)
    expect(event.defaultPrevented).toBe(true)
    expect(highlight).toHaveBeenCalledTimes(1)
  })

  it.each([{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { repeat: true }, { key: 'j' }])('leaves %o alone', (init) => {
    const { state, highlight, press } = setup()
    state.ready = true

    const { handled, event } = press(init)

    expect(handled).toBe(false)
    expect(event.defaultPrevented).toBe(false)
    expect(highlight).not.toHaveBeenCalled()
  })

  it('does nothing without a selection, now or later', () => {
    const { state, highlight, key, press } = setup()

    expect(press().handled).toBe(false)
    state.ready = true
    key.flush()

    expect(highlight).not.toHaveBeenCalled()
  })

  it('holds an early press until the selection is ready and applies it once', () => {
    const { state, highlight, key, press } = setup()
    state.selecting = true

    expect(press().handled).toBe(true)
    key.flush()
    expect(highlight).not.toHaveBeenCalled()

    state.ready = true
    key.flush()
    key.flush()
    expect(highlight).toHaveBeenCalledTimes(1)
  })

  it('drops an early press that was cancelled or is too old', () => {
    const { state, highlight, key, press } = setup()
    state.selecting = true

    press()
    key.cancel()
    state.ready = true
    key.flush()

    state.ready = false
    press()
    vi.advanceTimersByTime(4001)
    state.ready = true
    key.flush()

    expect(highlight).not.toHaveBeenCalled()
  })
})
