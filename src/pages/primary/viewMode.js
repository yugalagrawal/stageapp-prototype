import { useSyncExternalStore } from 'react'

// Which work the Partner is looking at: pickups | deliveries | longhaul.
// Shared by Home and Run Sheets so the choice follows the partner around (resets on reload).
let mode = 'pickups'
const listeners = new Set()
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }

export function useViewMode() {
  const value = useSyncExternalStore(subscribe, () => mode)
  const set = (m) => { mode = m; listeners.forEach((fn) => fn()) }
  return [value, set]
}
