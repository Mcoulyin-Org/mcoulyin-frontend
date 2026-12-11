// The splash on opening: the mark settles in, then the name is revealed from it, as the side bar
// reveals it when it opens; then the splash fades away over the home screen, which is already
// there underneath. Once per tab, and never with reduced motion.

import { useEffect, useState } from 'react'
import { Wordmark } from './ui'

const KEY = 'workbench.splash.v1'
const LIFETIME = 1650 // ms, the end of `splash-out` below

function shouldShow(): boolean {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try {
    return !sessionStorage.getItem(KEY)
  } catch {
    return true // storage blocked: show it, it is harmless
  }
}

export function Splash() {
  const [shown, setShown] = useState(shouldShow)

  // A timer, not animationend: a background tab may never run the animation.
  useEffect(() => {
    if (!shown) return
    try {
      sessionStorage.setItem(KEY, '1')
    } catch {
      // storage blocked: it shows again next time
    }
    const timer = window.setTimeout(() => setShown(false), LIFETIME)
    return () => window.clearTimeout(timer)
  }, [shown])

  if (!shown) return null
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-bg animate-[splash-out_300ms_ease-in_1350ms_forwards]"
    >
      {/* The clip starts just past the mark, so only the mark shows, then opens to the whole name */}
      <div className="animate-[splash-mark_420ms_var(--ease-atelier)_both]" dir="ltr">
        <div className="animate-[splash-reveal_640ms_var(--ease-atelier)_380ms_both]">
          <span className="md:hidden">
            <Wordmark height={48} />
          </span>
          <span className="hidden md:block">
            <Wordmark height={60} />
          </span>
        </div>
      </div>
    </div>
  )
}
