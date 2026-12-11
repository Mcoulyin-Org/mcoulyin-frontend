// The splash on opening: plays the theme-matched brand logo reveal video once, then fades away
// over the home screen already underneath. Skipped when prefers-reduced-motion is enabled.

import { useEffect, useRef, useState } from 'react'
import type { Theme } from '../lib/theme'

const VIDEO_LIGHT = `${import.meta.env.BASE_URL}brand/qanun-reveal.mp4`
const VIDEO_DARK = `${import.meta.env.BASE_URL}brand/qanun-reveal-dark.mp4`
const LENGTH = 4100 // ms, the video's length (4.02 s) plus a little
const FADE = 450 // ms

type Phase = 'play' | 'out' | 'done'

export function Splash({ theme }: { theme: Theme }) {
  const [phase, setPhase] = useState<Phase>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'play',
  )
  // Lock the splash video to the initial theme so a mid-splash toggle doesn't restart the video.
  const [initialTheme] = useState<Theme>(theme)
  const video = useRef<HTMLVideoElement>(null)
  const dark = initialTheme === 'dark'

  // The video ends the splash. If it cannot play (autoplay refused, a decode error, a tab in the
  // background), a timer of the video's length ends it anyway, so the splash never hangs.
  useEffect(() => {
    if (phase !== 'play') return
    video.current?.play().catch(() => setPhase('out'))
    const timer = window.setTimeout(() => setPhase('out'), LENGTH + 1500)
    return () => window.clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    if (phase !== 'out') return
    const timer = window.setTimeout(() => setPhase('done'), FADE)
    return () => window.clearTimeout(timer)
  }, [phase])

  if (phase === 'done') return null
  return (
    <div
      aria-hidden
      style={{ transitionDuration: `${FADE}ms` }}
      className={`bg-grid pointer-events-none fixed inset-0 z-[60] flex items-center justify-center px-4 transition-opacity ease-in ${
        phase === 'out' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Light video has a #ffffff backdrop (removed via mix-blend-multiply); dark video has a
          #181a1a backdrop, which contrast-[1.3] crushes to pure #000000 so mix-blend-lighten
          blends it seamlessly into our dark green #0a110e theme with zero visible frame. */}
      <video
        ref={video}
        src={dark ? VIDEO_DARK : VIDEO_LIGHT}
        muted
        playsInline
        autoPlay
        preload="auto"
        disablePictureInPicture
        onEnded={() => setPhase('out')}
        onError={() => setPhase('out')}
        className={`aspect-video w-full max-w-[760px] object-contain ${
          dark ? 'contrast-[1.3] mix-blend-lighten' : 'brightness-[1.02] mix-blend-multiply'
        }`}
      />
    </div>
  )
}
