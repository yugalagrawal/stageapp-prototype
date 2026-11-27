import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import TopBar from './TopBar'
import NavBar from './NavBar'

// Shared frame for every LT Team app screen: optional page header + the same bottom nav (Activity, Home, Profile).
export const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
export const CTA = 'flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,.6)] transition active:scale-[.98] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none'
export const GHOST = 'flex h-12 w-full items-center justify-center rounded-2xl bg-white text-[15px] font-bold text-slate-800 ring-1 ring-slate-300 transition active:scale-[.98] active:bg-slate-50'

// Re-render every few seconds so waiting times stay live.
export function useTick(ms = 15000) {
  const [, set] = useState(0)
  useEffect(() => { const i = setInterval(() => set((n) => n + 1), ms); return () => clearInterval(i) }, [ms])
  return () => set((n) => n + 1)
}

export default function LtFrame({ title, subtitle, back, header, overlay, children }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-[#FBFAF8] pb-[22px] pt-[54px] text-brand-navy">
      {header || (title && <TopBar title={title} subtitle={subtitle} back={back} />)}
      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8 pt-1">{children}</div>
      <NavBar
        fresh
        left={[{ to: '/lt/activity', label: 'Activity', icon: 'history' }]}
        right={[{ to: '/lt/profile', label: 'Profile', icon: 'user' }]}
        center={{ icon: 'home', label: 'Home', active: pathname === '/lt', onClick: () => navigate('/lt') }}
      />
      {overlay}
    </div>
  )
}
