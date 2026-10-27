import Icon from './Icon'
import { useDrawer } from '../context/DrawerContext'

// Hamburger that opens the account menu — top-left of every main tab.
export default function MenuButton() {
  const drawer = useDrawer()
  return (
    <button onClick={() => drawer?.open()} aria-label="Open menu" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand-navy shadow-[0_6px_16px_-8px_rgba(15,27,61,.35)] ring-1 ring-slate-200/80 transition active:scale-95">
      <Icon name="menu" className="h-[22px] w-[22px]" strokeWidth={1.9} />
    </button>
  )
}
