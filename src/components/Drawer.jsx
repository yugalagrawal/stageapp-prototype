import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useDrawer } from '../context/DrawerContext'
import { getPartner, logout, isPrimary } from '../data/session'
import { getDriverPrs, getPickups, isOnDuty, setDutyStatus } from '../data/prs'
import { Switch } from './ui'
import { unreadCount } from '../data/stage'
import flowLogo from '../assets/flow-logo-light.svg'
import Icon from './Icon'

const DRIVER_MENU = [
  { title: 'Work', items: [
    { to: '/home', label: "Today's pickups", icon: 'box' },
    { to: '/route', label: 'Route', icon: 'route' },
    { to: '/scan', label: 'Scan packages', icon: 'scan' },
    { to: '/exceptions', label: 'Exceptions', icon: 'alert', badgeKey: 'exceptions' },
    { to: '/pickup-history', label: 'Pickup history', icon: 'history' },
  ] },
  { title: 'Account', items: [
    { to: '/profile', label: 'My profile & vehicle', icon: 'user' },
    { to: '/partners', label: 'My partners', icon: 'warehouse' },
    { to: '/language', label: 'Change language', icon: 'globe' },
  ] },
]

// Trips, Fleet, Finance live in the bottom nav, so the menu keeps only what is not there.
const PRIMARY_MENU = [
  { title: 'Manage', items: [
    { to: '/fleet-map', label: 'Track Fleet', icon: 'pin' },
    { to: '/drivers/new', label: 'Add Driver', icon: 'userPlus' },
    { to: '/coming-soon?title=Add%20Vehicle&text=Add%20a%20new%20vehicle%20to%20your%20fleet.&icon=truck', label: 'Add Vehicle', icon: 'truck' },
    { to: '/coming-soon?title=Teams&text=Group%20your%20drivers%20by%20area%20or%20hub.&icon=users', label: 'Add Team', icon: 'users', soon: true },
    { to: '/coming-soon?title=Analytics&text=Insights%20on%20your%20trips%2C%20fleet%20and%20earnings.&icon=chart', label: 'Analytics', icon: 'chart', soon: true },
  ] },
  { title: 'Account', items: [
    { to: '/profile', label: 'My Profile', icon: 'user' },
    { to: '/partner-info', label: 'Partner Info', icon: 'info' },
    { to: '/language', label: 'Change language', icon: 'globe' },
  ] },
]

export default function Drawer() {
  const { isOpen, close } = useDrawer()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [, force] = useState(0)
  const partner = getPartner()
  const primary = isPrimary()
  const menu = primary ? PRIMARY_MENU : DRIVER_MENU
  const exceptionCount = primary ? 0 : getPickups().filter((p) => p.exception).length
  const driverId = partner?.driverId
  const midRun = !primary && driverId && getDriverPrs(driverId)?.state === 'in_progress'
  const onDuty = driverId ? isOnDuty(driverId) : true

  function go(to) {
    close()
    navigate(to)
  }

  function handleLogout() {
    close()
    logout()
    navigate('/login')
  }

  const active = (to) => {
    if (to.includes('?')) return false
    if (to === '/drivers') return pathname === '/drivers' || (pathname.startsWith('/drivers/') && pathname !== '/drivers/new')
    return pathname === to || pathname.startsWith(`${to}/`)
  }
  const unread = unreadCount()
  const badge = (key) => (key === 'exceptions' ? exceptionCount : key === 'unread' ? unread : 0)

  return (
    <>
      <div onClick={close} className={`absolute inset-0 z-30 bg-slate-900/40 transition-opacity ${isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`} />
      <div className={`absolute inset-y-0 left-0 z-40 flex w-[86%] max-w-[340px] flex-col overflow-hidden rounded-r-[32px] bg-white shadow-[0_0_50px_rgba(15,27,61,.35)] transition-transform duration-200 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* header */}
        <div className="relative shrink-0 overflow-hidden bg-[radial-gradient(110%_90%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-5 pt-[68px]">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <button onClick={() => go('/profile')} aria-label="Open my profile" className="relative flex w-full items-center gap-3.5 text-left transition active:scale-[0.99]">
            <span className="relative shrink-0">
              <span className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-gradient-to-br from-brand-orange-light to-brand-orange text-[22px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(217,79,28,.7)]">{partner?.name?.[0]}</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[19px] font-extrabold leading-tight tracking-tight text-brand-navy">{partner?.name}</p>
              <p className="truncate text-[13px] text-slate-500">{partner?.org}</p>
            </div>
            <Icon name="chevronRight" className="ml-auto h-5 w-5 shrink-0 text-slate-400" strokeWidth={2.2} />
          </button>
          <span className="relative mt-3.5 inline-flex rounded-full bg-white px-3 py-1 text-[11.5px] font-bold text-brand-orange-dark shadow-soft ring-1 ring-orange-100">{primary ? 'User Label: Primary' : `Driver · ${partner?.vehicle}`}</span>

          {!primary && (
            <div className="relative mt-3.5 flex items-center justify-between rounded-2xl bg-white px-3.5 py-3 shadow-soft ring-1 ring-orange-100">
              <span>
                <span className="block text-[14px] font-bold text-brand-navy">{onDuty ? 'On duty' : 'Off duty'}</span>
                <span className="block text-[12px] text-slate-500">{midRun ? 'Finish your run to change' : onDuty ? 'Receiving run sheets' : 'Not receiving run sheets'}</span>
              </span>
              <Switch on={onDuty} disabled={midRun} label="On duty" onChange={(v) => { setDutyStatus(driverId, v); force((n) => n + 1) }} />
            </div>
          )}
        </div>

        {/* menu */}
        <nav className="no-scrollbar flex-1 overflow-y-auto px-3 pb-2 pt-3">
          {menu.map((group, gi) => (
            <div key={gi} className="mb-2">
              {group.title && <p className="px-3 pb-1.5 pt-3 text-[11.5px] font-bold uppercase tracking-[0.14em] text-slate-400">{group.title}</p>}
              {group.items.map((item) => {
                const on = item.to && active(item.to)
                const n = badge(item.badgeKey)
                const inner = (
                  <>
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${on ? 'bg-brand-orange text-white' : 'bg-slate-100 text-slate-500'}`}><Icon name={item.icon} className="h-[18px] w-[18px]" strokeWidth={1.9} /></span>
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.soon && <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-brand-orange-dark">Coming soon</span>}
                    {n > 0 && <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-orange px-1.5 text-[11px] font-bold text-white">{n}</span>}
                  </>
                )
                const cls = `flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-[15.5px] transition active:scale-[0.99] ${on ? 'bg-orange-50 font-bold text-brand-orange-dark' : 'font-semibold text-brand-navy active:bg-slate-50'}`
                return item.href ? (
                  <a key={item.label} href={item.href} className={cls}>{inner}</a>
                ) : (
                  <button key={item.to} onClick={() => go(item.to)} className={cls}>{inner}</button>
                )
              })}
            </div>
          ))}
        </nav>

        {/* footer */}
        <div className="shrink-0 px-4 pb-6 pt-3">
          <button onClick={handleLogout} className="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-soft transition active:scale-[0.98] active:bg-slate-50">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-rose-600"><Icon name="logout" className="h-5 w-5" strokeWidth={2} /></span>
            <span className="flex-1 text-[15.5px] font-bold text-rose-600">Log out</span>
            <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" />
          </button>
          <img src={flowLogo} alt="FLOW by LetsTransport" className="mt-4 block h-9 w-auto" />
        </div>
      </div>
    </>
  )
}
