import { describe, expect, it, vi } from 'vitest'
import { watchAppUpdate } from './appUpdate.js'

function setup({ controller = null, visibilityState = 'visible' } = {}) {
  const update = vi.fn(() => Promise.resolve())
  const sw = Object.assign(new EventTarget(), { controller, getRegistration: () => Promise.resolve({ update }) })
  const doc = Object.assign(new EventTarget(), { visibilityState })
  const onReady = vi.fn()
  const stop = watchAppUpdate(onReady, { sw, doc })
  return { sw, doc, update, onReady, stop }
}
const change = (sw) => sw.dispatchEvent(new Event('controllerchange'))
const flush = () => new Promise((r) => setTimeout(r))

describe('watchAppUpdate', () => {
  it('zgłasza nową wersję, gdy strona działała już na poprzedniej', () => {
    const { sw, onReady, stop } = setup({ controller: {} })
    change(sw)
    expect(onReady).toHaveBeenCalledTimes(1)
    stop()
  })

  it('pomija pierwszą instalację, zgłasza dopiero kolejną', () => {
    const { sw, onReady, stop } = setup()
    change(sw)
    expect(onReady).not.toHaveBeenCalled()
    change(sw)
    expect(onReady).toHaveBeenCalledTimes(1)
    stop()
  })

  it('sprawdza wersję po powrocie do karty, ale nie w tle', async () => {
    const { doc, update, stop } = setup({ controller: {} })
    doc.dispatchEvent(new Event('visibilitychange'))
    await flush()
    expect(update).toHaveBeenCalledTimes(1)
    doc.visibilityState = 'hidden'
    doc.dispatchEvent(new Event('visibilitychange'))
    await flush()
    expect(update).toHaveBeenCalledTimes(1)
    stop()
  })

  it('po sprzątnięciu nie reaguje; bez service workera nic nie robi', () => {
    const { sw, onReady, stop } = setup({ controller: {} })
    stop()
    change(sw)
    expect(onReady).not.toHaveBeenCalled()
    expect(() => watchAppUpdate(onReady, { sw: null, doc: {} })()).not.toThrow()
  })
})
