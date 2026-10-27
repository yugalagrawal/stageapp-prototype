import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { unreadCount } from '../data/stage'

// Header actions (help + notifications) with the Help Centre sheet. Pass
// `issueTo` (a route) to offer "Report a pickup issue" for the current stop.
export default function HeaderActions({ issueTo, dark = false }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const btn = `flex h-11 w-11 items-center justify-center rounded-full ${dark ? 'border border-white/20 bg-white/10 text-white active:bg-white/20' : 'bg-white text-brand-navy shadow-[0_6px_16px_-8px_rgba(15,27,61,.35)] ring-1 ring-slate-200/80 transition active:scale-95'}`

  return (
    <>
      <div className="flex items-center gap-2">
        <button className={btn} aria-label="Help centre" onClick={() => setOpen(true)}><Icon name="help" className="h-[22px] w-[22px]" strokeWidth={1.9} /></button>
        <button className={`${btn} relative`} aria-label="Notifications" onClick={() => navigate('/notifications')}>
          <Icon name="bell" className="h-[22px] w-[22px]" strokeWidth={1.9} />
          {unreadCount() > 0 && <span className="absolute -right-1 -top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-brand-orange px-1 text-[11px] font-bold text-white ring-2 ring-white">{unreadCount()}</span>}
        </button>
      </div>

      {open && createPortal(
        <div className="absolute inset-0 z-[55] flex flex-col justify-end bg-slate-900/40">
          <button type="button" aria-label="Close" className="flex-1" onClick={() => setOpen(false)} />
          <div className="rounded-t-[28px] bg-white px-5 pb-8 pt-3 shadow-[0_-12px_40px_rgba(15,27,61,0.25)]">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[20px] font-extrabold tracking-tight text-brand-navy">Help & support</h2>
                <p className="mt-0.5 text-[13px] text-slate-500">We’re here to help</p>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 active:bg-slate-200"><Icon name="x" className="h-5 w-5" strokeWidth={2.2} /></button>
            </div>
            <div className="mt-4 space-y-2.5">
              {issueTo && (
                <button onClick={() => { setOpen(false); navigate(issueTo) }} className="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200 p-3.5 text-left transition active:scale-[0.99] active:bg-slate-50">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-rose-500"><Icon name="alert" className="h-5 w-5" strokeWidth={2} /></span>
                  <span className="flex-1">
                    <span className="block text-[15px] font-bold text-brand-navy">Report an issue with this pickup</span>
                    <span className="block text-[12.5px] text-slate-500">Customer unavailable, delay, wrong address</span>
                  </span>
                  <Icon name="chevronRight" className="h-5 w-5 text-slate-300" />
                </button>
              )}
              <a href="mailto:support@letstransport.team" className="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200 p-3.5 text-left transition active:scale-[0.99] active:bg-slate-50">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="mail" className="h-5 w-5" strokeWidth={2} /></span>
                <span className="flex-1">
                  <span className="block text-[15px] font-bold text-brand-navy">Email support</span>
                  <span className="block text-[12.5px] text-slate-500">support@letstransport.team</span>
                </span>
                <Icon name="chevronRight" className="h-5 w-5 text-slate-300" />
              </a>
              <div className="flex w-full items-center gap-3.5 rounded-2xl border border-slate-200 p-3.5 opacity-70">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><Icon name="chat" className="h-5 w-5" strokeWidth={2} /></span>
                <span className="flex-1">
                  <span className="block text-[15px] font-bold text-brand-navy">Chat support</span>
                  <span className="block text-[12.5px] text-slate-500">Chat with our team</span>
                </span>
                <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-brand-orange-dark">Coming soon</span>
              </div>
            </div>
          </div>
        </div>,
        document.getElementById('phone-screen') ?? document.body,
      )}
    </>
  )
}
