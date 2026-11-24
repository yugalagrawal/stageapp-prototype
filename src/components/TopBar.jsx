import { useNavigate } from 'react-router-dom'
import Icon from './Icon'
import MenuButton from './MenuButton'

// Page header: round Back (or menu) button + 26px title + small description, flat on the page colour.
export default function TopBar({ title, subtitle, back, menu, right }) {
  const navigate = useNavigate()
  return (
    <div className="shrink-0 bg-[#FBFAF8] px-5 pb-4 pt-2">
      <div className="flex items-center gap-3">
        {back && (
          <button onClick={() => navigate(-1)} aria-label="Back" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50">
            <Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} />
          </button>
        )}
        {menu && <MenuButton />}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[26px] font-extrabold leading-tight tracking-tight">{title}</h1>
          {subtitle && <p className="truncate text-[13px] font-medium text-slate-500">{subtitle}</p>}
        </div>
        {right}
      </div>
    </div>
  )
}
