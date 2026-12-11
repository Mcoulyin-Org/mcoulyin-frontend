// The splash on opening: the brand's logo reveal (public/brand/qanun-reveal.mp4) plays once, then
// the splash fades away over the home screen, already there underneath. On every load; never with
// reduced motion.

import { useEffect, useRef, useState } from 'react'

const VIDEO = `${import.meta.env.BASE_URL}brand/qanun-reveal.mp4`
const LENGTH = 4100 // ms, the video's length (4.02 s) plus a little
const FADE = 450 // ms

type Phase = 'play' | 'out' | 'done'

export function Splash() {
  const [phase, setPhase] = useState<Phase>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'play',
  )
  const video = useRef<HTMLVideoElement>(null)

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
      className={`pointer-events-none fixed inset-0 z-[60] flex bg-bg items-center justify-center transition-opacity ease-in ${
        phase === 'out' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* The video's background is #fdfdfd: a touch of brightness lifts it to the page's white, so its
          frame never shows; the green and black of the logo barely move */}
      <video
        ref={video}
        src={VIDEO}
        muted
        playsInline
        autoPlay
        preload="auto"
        disablePictureInPicture
        onEnded={() => setPhase('out')}
        onError={() => setPhase('out')}
        className="aspect-video w-full max-w-[760px] object-contain brightness-[1.02]"
      />
    </div>
  )
}
