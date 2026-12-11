// The phone layout (M-FR screens) applies below Tailwind's `md` breakpoint; the full desktop layout
// (open side bar, drafting side by side) from `lg`.

import { useSyncExternalStore } from 'react'

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
  )
}

export const useIsPhone = () => useMedia('(max-width: 767.98px)')
export const useIsWide = () => useMedia('(min-width: 1024px)')
