import { mapWithBreaks } from './async'
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('mapWithBreaks', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('yields with scheduler.yield() when the browser has it', async () => {
    const yieldSpy = vi.fn(() => Promise.resolve())
    vi.stubGlobal('scheduler', { yield: yieldSpy })

    const result = await mapWithBreaks([1, 2, 3], (n) => n * 2, 0)

    expect(result).toEqual([2, 4, 6])
    expect(yieldSpy).toHaveBeenCalledTimes(3)
  })

  it('falls back to a MessageChannel when scheduler.yield() is missing', async () => {
    vi.stubGlobal('scheduler', { postTask: vi.fn() })
    let channels = 0
    const NativeMessageChannel = globalThis.MessageChannel
    vi.stubGlobal(
      'MessageChannel',
      class extends NativeMessageChannel {
        constructor() {
          super()
          channels += 1
        }
      },
    )

    const result = await mapWithBreaks([1, 2, 3], (n) => n * 2, 0)

    expect(result).toEqual([2, 4, 6])
    expect(channels).toBe(3)
  })

  it('does not break between items inside the release interval', async () => {
    const yieldSpy = vi.fn(() => Promise.resolve())
    vi.stubGlobal('scheduler', { yield: yieldSpy })

    await mapWithBreaks([1, 2, 3], (n) => n, 60_000)

    expect(yieldSpy).not.toHaveBeenCalled()
  })
})
