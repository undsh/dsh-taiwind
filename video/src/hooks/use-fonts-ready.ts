import { useEffect } from 'react'
import { continueRender, delayRender } from 'remotion'

export const useFontsReady = (): void => {
  useEffect(() => {
    const handle = delayRender('Waiting for fonts to load')
    let settled = false

    const done = () => {
      if (settled) {
        return
      }
      settled = true
      continueRender(handle)
    }

    const timeout = window.setTimeout(done, 2500)

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(done).catch(done)
    } else {
      done()
    }

    return () => {
      window.clearTimeout(timeout)
      done()
    }
  }, [])
}
