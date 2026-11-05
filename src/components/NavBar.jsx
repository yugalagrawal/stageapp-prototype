import { NavLink } from 'react-router-dom'
import Icon from './Icon'

// Flush bottom nav: two tabs, an inline centre action (neutral white; solid orange only while selected), two tabs.
// Orange always means "you are here" — never more than one orange item.
function Tab({ to, label, icon, badge = 0, fresh }) {
  return (
    <NavLink to={to} className="flex flex-1 flex-col items-center gap-1 pb-2 active:opacity-70">
      {({ isActive }) => (
        <>
          <span className={`relative flex h-8 w-14 items-center justify-center rounded-full transition ${isActive ? (fresh ? 'bg-[#FDEBDD] text-[#F97316]' : 'bg-orange-100 text-brand-orange') : 'text-slate-500'}`}>
            <Icon name={icon} className="h-6 w-6" strokeWidth={isActive ? 2.1 : 1.8} />
            {badge > 0 && <span className="absolute right-1 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white ring-2 ring-white">{badge}</span>}
          </span>
          <span className={`text-[10.5px] leading-none ${isActive ? (fresh ? 'font-bold text-[#F97316]' : 'font-bold text-brand-orange') : 'font-medium text-slate-600'}`}>{label}</span>
        </>
      )}
    </NavLink>
  )
}

export default function NavBar({ left, right, center, fresh }) {
  return (
    <div className="relative z-10 flex h-[74px] shrink-0 items-end border-t border-slate-200/80 bg-white/95 backdrop-blur">
      {left.map((t) => <Tab key={t.to} {...t} fresh={fresh} />)}
      <button type="button" onClick={center.onClick} aria-label={center.label} className="flex flex-1 flex-col items-center pb-2 active:opacity-80">
        <span className={`flex h-[56px] w-[56px] items-center justify-center rounded-full transition ${center.active ? (fresh ? 'text-white bg-[#F97316] shadow-[0_8px_18px_-6px_rgba(249,115,22,.7)]' : 'text-white bg-brand-orange shadow-[0_8px_18px_-6px_rgba(249,115,22,.7)]') : 'bg-white text-slate-500 ring-1 ring-slate-300 shadow-soft'}`}>
          <Icon name={center.icon} className="h-7 w-7" strokeWidth={2.1} />
        </span>
      </button>
      {right.map((t) => <Tab key={t.to} {...t} fresh={fresh} />)}
    </div>
  )
}
