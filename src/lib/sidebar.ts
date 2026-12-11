// Whether the desktop side bar is open or folded to a rail.

import { useCallback, useState } from 'react'

const SIDEBAR_KEY = 'workbench.sidebar.v1'

function readInitialSidebar(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const saved = window.localStorage.getItem(SIDEBAR_KEY)
    if (saved === 'open') return true
    if (saved === 'folded') return false
  } catch {
    // Ignore storage errors (private mode / restricted iframes).
  }
  return window.matchMedia('(min-width: 1024px)').matches
}

/** Open on wide screens unless the user folded it; the choice is kept in this browser. */
export function useSidebarOpen() {
  const [open, setOpenState] = useState<boolean>(readInitialSidebar)

  const setOpen = useCallback((next: boolean | ((prev: boolean) => boolean)) => {
    setOpenState((prev) => {
      const value = typeof next === 'function' ? next(prev) : next
      try {
        window.localStorage.setItem(SIDEBAR_KEY, value ? 'open' : 'folded')
      } catch {
        // Ignore storage errors.
      }
      return value
    })
  }, [])

  const toggle = useCallback(() => setOpen((was) => !was), [setOpen])

  return [open, toggle, setOpen] as const
}
