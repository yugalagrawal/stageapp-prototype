import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPickups, PICKUP_STATUS } from '../data/prs'
import { nextRouteFor, stepLabel, isActive, slotShort } from './pickupHelpers'
import BottomNav from '../components/BottomNav'
import Icon from '../components/Icon'

// The Scan shortcut resumes whatever is going on: one pickup mid-way → straight back into it (at the exact step:
// dockets, which docket to label, stick & scan); several → pick which; nothing started → which pickup did you reach?
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
const rise = (ms) => ({ animation: `scan-rise .45s ${ms}ms cubic-bezier(.2,.8,.3,1) both` })

export default function ScanEntry() {
  const navigate = useNavigate()
  const all = getPickups()
  const active = all.filter(isActive)
  const notStarted = all.filter((p) => p.status === PICKUP_STATUS.PENDING)

  useEffect(() => {
    if (active.length === 1) navigate(nextRouteFor(active[0]), { replace: true })
  }, [active.length])
  if (active.length === 1) return null

  const title = active.length > 1 ? 'Where were you?' : notStarted.length ? 'Which pickup did you reach?' : 'All pickups done'
  const sub = active.length > 1 ? 'Pick up where you left off' : notStarted.length ? 'Start it to create dockets and scan' : 'Nothing left to scan'

  return (
    <div className="relative -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-5">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center gap-4">
            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-orange text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.7)]" style={{ animation: 'scan-glow 2.2s ease-in-out infinite' }}>
              <Icon name="scan" className="relative h-7 w-7" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">{title}</h1>
              <p className="text-[14.5px] font-medium text-slate-500">{sub}</p>
            </div>
          </div>
        </div>

        <div className="relative -mt-6 space-y-6 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          {active.length > 1 && (
            <div className="space-y-3">
              {active.map((p, i) => (
                <button key={p.id} onClick={() => navigate(nextRouteFor(p))} className={`${CARD} block w-full p-4 text-left transition active:bg-slate-50`} style={rise(i * 90)}>
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-brand-orange"><Icon name="scan" className="h-5 w-5" strokeWidth={2.2} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] font-extrabold leading-tight tracking-tight">{p.client}</span>
                      <span className="block truncate text-[13px] font-semibold text-brand-orange-dark">{stepLabel(p)}</span>
                    </span>
                    <span className="flex h-10 shrink-0 items-center gap-1 rounded-xl bg-brand-orange px-3.5 text-[14px] font-bold text-white">Continue<Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.6} /></span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {notStarted.length > 0 && (
            <div>
              {active.length > 0 && <h2 className="mb-3 text-[18px] font-extrabold tracking-tight">Not started <span className="text-[14px] font-semibold text-slate-400">{notStarted.length}</span></h2>}
              <div className="space-y-3">
                {notStarted.map((p, i) => (
                  <button key={p.id} onClick={() => navigate(nextRouteFor(p))} className={`${CARD} block w-full p-4 text-left transition active:bg-slate-50`} style={rise(150 + i * 90)}>
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-500 ring-1 ring-slate-200"><Icon name="pin" className="h-5 w-5" strokeWidth={2.2} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[17px] font-extrabold leading-tight tracking-tight">{p.client}</span>
                        <span className="block truncate text-[13px] text-slate-500">{p.address}</span>
                        <span className="block text-[12.5px] font-semibold tabular-nums text-slate-400">{slotShort(p.slot)}</span>
                      </span>
                      <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" strokeWidth={2.4} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {active.length === 0 && notStarted.length === 0 && (
            <div className="flex flex-col items-center py-10 text-center" style={rise(100)}>
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Icon name="check" className="h-10 w-10" strokeWidth={2.4} /></span>
              <button onClick={() => navigate('/home')} className="mt-6 h-14 rounded-2xl bg-brand-orange px-8 text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]">See pickup list</button>
            </div>
          )}
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
