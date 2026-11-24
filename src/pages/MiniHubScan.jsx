import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPickups, getActivePrs, scanAtMiniHub, PICKUP_STATUS } from '../data/prs'
import TopBar from '../components/TopBar'
import BottomNav from '../components/BottomNav'
import Icon from '../components/Icon'
import Ring from '../components/Ring'
import { fmtDocket } from '../data/docketKit'

const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'

// Final leg of the lifecycle: once every pickup on the PRS has been Picked
// Up, the partner drops the dockets at the assigned Mini Hub and scans each
// one in — Reached Mini Hub is the resulting status per docket/pickup.
export default function MiniHubScan() {
  const navigate = useNavigate()
  const prs = getActivePrs()
  const [, bump] = useState(0)
  const pickups = getPickups()

  const pending = pickups.filter((p) => p.status === PICKUP_STATUS.PICKED_UP)
  const done = pickups.filter((p) => p.status === PICKUP_STATUS.REACHED_MINI_HUB)
  const allDone = pending.length === 0 && done.length === pickups.length
  const pct = pickups.length ? Math.round((done.length / pickups.length) * 100) : 0

  function handleScan(id) {
    scanAtMiniHub(id)
    bump((n) => n + 1)
  }

  const docketOf = (p) => fmtDocket(p.docketNumber) || '—'

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-[#FBFAF8] pb-[22px] pt-[54px] text-brand-navy">
      <TopBar title="Mini hub drop" subtitle="Hand over the parcels and scan them in" back />
      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8 pt-1">
        {/* where + progress */}
        <div className={`${CARD} overflow-hidden shadow-[0_16px_34px_-16px_rgba(249,115,22,.35)]`}>
          <div className="flex items-center gap-3.5 p-4 pb-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="pin" className="h-5 w-5" strokeWidth={2.2} /></span>
            <div className="min-w-0">
              <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">Dropping at</p>
              <p className="truncate text-[18px] font-extrabold leading-tight tracking-tight">{prs.hubName}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 border-t border-slate-100 p-4">
            <Ring pct={pct} />
            <div>
              <p className="text-[15px] font-bold leading-tight">Dockets scanned in</p>
              <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight">{done.length}<span className="text-[20px] font-semibold text-slate-400">/{pickups.length}</span></p>
            </div>
          </div>
        </div>

        {allDone ? (
          <div className={`${CARD} mt-6 flex flex-col items-center px-6 py-9 text-center`}>
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60"><Icon name="checkCircle" className="h-9 w-9" /></span>
            <p className="mt-4 text-[22px] font-extrabold tracking-tight">All dockets reached the hub</p>
            <p className="mt-1 text-[14.5px] text-slate-500">{prs.id} is complete.</p>
            <button onClick={() => navigate('/home')} className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,.6)] transition active:scale-[.98]">Back to home<Icon name="chevronRight" className="h-5 w-5" /></button>
          </div>
        ) : (
          <>
            {pending.length > 0 && (
              <>
                <div className="mb-3 mt-7 flex items-baseline justify-between">
                  <h2 className="text-[20px] font-extrabold tracking-tight">To scan in</h2>
                  <p className="text-[13.5px] font-medium text-slate-500">{pending.length} left</p>
                </div>
                <div className="space-y-3">
                  {pending.map((p) => (
                    <div key={p.id} className={`${CARD} flex items-center gap-3 p-4`}>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{p.client}</p>
                        <p className="mt-0.5 text-[13px] font-semibold tabular-nums text-slate-500">Docket {docketOf(p)}</p>
                      </div>
                      <button onClick={() => handleScan(p.id)} className="flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-brand-orange px-5 text-[15px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(249,115,22,.6)] transition active:scale-95"><Icon name="scan" className="h-[18px] w-[18px]" strokeWidth={2.2} />Scan in</button>
                    </div>
                  ))}
                </div>
              </>
            )}
            {pending.length === 0 && done.length === 0 && (
              <div className={`${CARD} mt-6 px-6 py-10 text-center`}>
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-brand-orange"><Icon name="box" className="h-7 w-7" /></span>
                <p className="mt-3 text-[17px] font-extrabold tracking-tight">Nothing to drop yet</p>
                <p className="mt-1 text-[13.5px] text-slate-500">Finish your pickups first. Their dockets show up here.</p>
              </div>
            )}
            {done.length > 0 && (
              <>
                <h2 className="mb-3 mt-7 text-[20px] font-extrabold tracking-tight">Scanned in</h2>
                <div className={`${CARD} divide-y divide-slate-100 overflow-hidden`}>
                  {done.map((p) => (
                    <div key={p.id} className="flex items-center gap-3 px-4 py-3.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Icon name="check" className="h-[18px] w-[18px]" strokeWidth={2.8} /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-bold leading-tight">{p.client}</p>
                        <p className="text-[12.5px] tabular-nums text-slate-500">Docket {docketOf(p)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
            <button onClick={() => navigate('/home')} className="mt-7 flex h-12 w-full items-center justify-center rounded-2xl bg-white text-[15px] font-bold text-slate-800 ring-1 ring-slate-300 transition active:scale-[.98] active:bg-slate-50">Back to home</button>
          </>
        )}
      </div>
      <BottomNav fresh />
    </div>
  )
}
