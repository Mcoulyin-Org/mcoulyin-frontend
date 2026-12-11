// Whether the desktop side bar is open or folded to a rail.

import { useState } from 'react'

const SIDEBAR_KEY = 'workbench.sidebar.v1'

/** Open on wide screens unless the user folded it; the choice is kept in this browser. */
export function useSidebarOpen() {
  const [open, setOpen] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_KEY)
    return saved ? saved === 'open' : window.matchMedia('(min-width: 1024px)').matches
  })
  const toggle = () =>
    setOpen((was) => {
      localStorage.setItem(SIDEBAR_KEY, was ? 'folded' : 'open')
      return !was
    })
  return [open, toggle] as const
}
