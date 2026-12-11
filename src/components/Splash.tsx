// The splash on opening, the side bar's reveal played once: the mark settles in, then the name
// fades in and opens beside it while the mark stays put. Then the splash fades away over the
// home screen, already there underneath. On every load; never with reduced motion.

import { useEffect, useState } from 'react'
import { Wordmark } from './ui'

const PLAY = 2900 // ms: the end of `splash-out` in index.css (2250 + 550), plus a frame or two of margin

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function Splash() {
  const [shown, setShown] = useState(() => !reducedMotion())
  const [playing, setPlaying] = useState(false)

  // Start only once the first frame is on screen: during a reload the page is busy mounting, and
  // an animation started then loses its first half. A timer, not animationend, removes it, so a
  // background tab never keeps it up.
  useEffect(() => {
    if (!shown) return
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setPlaying(true))
    })
    // A hidden tab paints no frames: start anyway after a second, so the splash never hangs.
    const fallback = window.setTimeout(() => setPlaying(true), 1000)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(fallback)
    }
  }, [shown])

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => setShown(false), PLAY)
    return () => window.clearTimeout(timer)
  }, [playing])

  if (!shown) return null
  return (
    <div
      aria-hidden
      data-splash={playing ? 'play' : 'wait'}
      className="splash pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-bg"
    >
      <div className="splash-mark" dir="ltr">
        {/* The clip starts just past the mark, so only the mark shows, then opens to the whole name */}
        <div className="splash-reveal">
          <span className="md:hidden">
            <Wordmark height={52} />
          </span>
          <span className="hidden md:block">
            <Wordmark height={68} />
          </span>
        </div>
      </div>
    </div>
  )
}
