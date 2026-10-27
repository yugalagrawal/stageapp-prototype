import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import { getNotifications, markAllRead, markRead } from '../data/stage'

// Notifications in the app language: peach header, white sheet, grouped by day,
// colour = kind (red urgent · orange work · green money · grey info), tap to jump to the thing.
const TONE = {
  urgent: 'bg-slate-100 text-rose-600',
  work: 'bg-orange-50 text-brand-orange',
  money: 'bg-emerald-50 text-emerald-600',
  info: 'bg-slate-100 text-slate-500',
}

export default function Notifications() {
  const navigate = useNavigate()
  const [, force] = useState(0)
  const items = getNotifications()
  const unread = items.filter((n) => n.unread).length
  const days = [...new Set(items.map((n) => n.day))]

  function open(n) {
    markRead(n.id)
    force((x) => x + 1)
    if (n.to) navigate(n.to)
  }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center justify-between">
            <button onClick={() => navigate(-1)} aria-label="Back" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
            {unread > 0 && <button onClick={() => { markAllRead(); force((x) => x + 1) }} className="rounded-full bg-white px-4 py-2 text-[13px] font-bold text-brand-orange-dark shadow-soft ring-1 ring-orange-100 active:scale-95">Mark all read</button>}
          </div>
          <div className="relative mt-4 flex items-end justify-between">
            <div>
              <h1 className="text-[28px] font-extrabold leading-tight tracking-tight">Notifications</h1>
              <p className="text-[13px] font-medium text-slate-500">{unread > 0 ? `${unread} new` : 'You’re all caught up'}</p>
            </div>
          </div>
        </div>

        <div className="relative -mt-6 rounded-t-[32px] bg-white px-5 pb-10 pt-6">
          {items.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-orange-50 text-brand-orange"><Icon name="bell" className="h-8 w-8" strokeWidth={1.8} /></span>
              <p className="mt-4 text-[18px] font-extrabold">No notifications yet</p>
            </div>
          ) : (
            days.map((day) => (
              <section key={day} className="mb-6 last:mb-0">
                <h2 className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.12em] text-slate-400">{day}</h2>
                <div className="space-y-2.5">
                  {items.filter((n) => n.day === day).map((n) => (
                    <button key={n.id} onClick={() => open(n)} className={`flex w-full items-start gap-3.5 rounded-3xl p-3.5 text-left transition active:scale-[0.99] ${n.unread ? 'border border-orange-200 bg-orange-50/50 shadow-soft' : 'border border-slate-200/80 bg-white'}`}>
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${TONE[n.type]}`}><Icon name={n.icon} className="h-5 w-5" strokeWidth={2} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className={`text-[15px] leading-tight ${n.unread ? 'font-extrabold' : 'font-bold'}`}>{n.title}</span>
                          <span className="shrink-0 text-[11.5px] font-medium text-slate-400">{n.time}</span>
                        </span>
                        <span className="mt-1 block text-[13.5px] leading-snug text-slate-600">{n.body}</span>
                      </span>
                      {n.unread && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-orange" />}
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
