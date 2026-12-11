// The phone layout (M-FR screens) applies below Tailwind's `md` breakpoint.

import { useSyncExternalStore } from 'react'

const PHONE = '(max-width: 767.98px)'

function subscribe(onChange: () => void) {
  const query = window.matchMedia(PHONE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export function useIsPhone(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches)
}
