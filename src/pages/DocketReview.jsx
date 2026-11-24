import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getPickup, getPickups, isReadyForMiniHub, PICKUP_STATUS } from '../data/prs'
import { fmtDocket } from '../data/docketKit'
import Icon from '../components/Icon'
import Confetti from '../components/Confetti'

// Shown right after the last sticker is scanned. The dockets were raised earlier — this is only the
// confirmation that the pickup is now Picked Up, then the way on to the next stop.
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
const rise = (ms) => ({ animation: `scan-rise .5s ${ms}ms cubic-bezier(.2,.8,.3,1) both` })

function CountUp({ to, suffix = '' }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    const t0 = performance.now()
    let raf
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 900)
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to])
  return <>{v}{suffix}</>
}

export default function DocketReview() {
  const { id } = useParams()
  const navigate = useNavigate()
  const pickup = getPickup(id)
  const [open, setOpen] = useState(null) // docket whose pack IDs are shown
  if (!pickup) return null

  // Next actionable stop in route order, so the primary action moves on to the run.
  const nextStop = getPickups().find((p) => p.id !== id && p.status !== PICKUP_STATUS.PICKED_UP && p.status !== PICKUP_STATUS.REACHED_MINI_HUB)
  const readyForMiniHub = isReadyForMiniHub()
  const rows = (pickup.dockets || []).map((d, i) => d && { d, i, packs: pickup.packs.filter((x) => x.docket === i) }).filter(Boolean)
  const dockets = rows.map((r) => r.d)
  const cta = nextStop ? { label: 'Go to next stop', sub: nextStop.client, go: () => navigate(`/pickup/${nextStop.id}`) }
    : readyForMiniHub ? { label: 'Continue to Mini Hub drop', go: () => navigate('/mini-hub-scan') }
    : { label: 'See pickup list', go: () => navigate('/home') }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[#FBFAF8] px-5 pb-14 pt-10 text-center">
          <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-emerald-300/60" style={{ animation: 'scan-ping 1.6s ease-out infinite' }} />
            <span className="absolute inset-0 rounded-full bg-emerald-300/40" style={{ animation: 'scan-ping 1.6s .5s ease-out infinite' }} />
            <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_18px_36px_-10px_rgba(16,185,129,.75)]" style={{ animation: 'scan-pop .6s ease-out' }}>
              <svg viewBox="0 0 24 24" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" strokeDasharray="34" style={{ animation: 'scan-tick .55s .35s ease-out both' }} /></svg>
            </span>
            <Confetti />
          </div>
          <h1 className="relative mt-5 text-[30px] font-extrabold leading-tight tracking-tight" style={rise(250)}>Pickup complete</h1>
          <p className="relative mt-0.5 text-[15px] font-medium text-slate-600" style={rise(350)}>{pickup.client} · Stop {pickup.sequence}</p>
        </div>

        <div className="relative -mt-6 space-y-5 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          <div className={`${CARD} grid grid-cols-3 divide-x divide-slate-100 py-4`} style={rise(450)}>
            {[['Dockets', <CountUp to={dockets.length || 1} />], ['Packages', <CountUp to={pickup.packagesCount || 0} />], ['Weight', <CountUp to={Math.round(dockets.reduce((n, d) => n + (d.actualWeightKg || 0), 0) || pickup.actualWeightKg || 0)} suffix=" kg" />]].map(([k, v]) => (
              <div key={k} className="px-3 text-center">
                <p className="text-[24px] font-extrabold leading-none tracking-tight tabular-nums">{v}</p>
                <p className="mt-1.5 text-[11.5px] font-bold uppercase tracking-wider text-slate-400">{k}</p>
              </div>
            ))}
          </div>

          <div style={rise(550)}>
            <h2 className="mb-3 text-[18px] font-extrabold tracking-tight">Dockets <span className="text-[14px] font-semibold text-slate-400">{rows.length}</span></h2>
            <div className="space-y-2.5">
              {rows.map((r, n) => {
                const isOpen = open === r.i
                return (
                  <div key={r.i} className={`${CARD} overflow-hidden`} style={rise(620 + n * 90)}>
                    <button type="button" onClick={() => setOpen(isOpen ? null : r.i)} className="flex w-full items-center gap-3.5 p-4 text-left active:bg-slate-50">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Icon name="check" className="h-5 w-5" strokeWidth={2.6} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{(r.d.consignee?.name || '').split(',')[0] || 'Consignee'}</span>
                        <span className="block truncate text-[13px] tabular-nums text-slate-500">{fmtDocket(r.d.docketNumber)} · {r.d.packagesCount} pkg · all scanned</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1 text-[12.5px] font-bold text-slate-500">Labels<Icon name="chevronDown" className={`h-4 w-4 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} strokeWidth={2.6} /></span>
                    </button>
                    <div className="grid transition-all duration-300 ease-out" style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}>
                      <div className="overflow-hidden">
                        <div className="divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/60">
                          {r.packs.map((pack, i) => (
                            <div key={pack.packId} className="flex items-center gap-3 px-4 py-2.5" style={isOpen ? { animation: `scan-rise .35s ${i * 40}ms ease-out both` } : undefined}>
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-extrabold tabular-nums text-slate-500 ring-1 ring-slate-200">{i + 1}</span>
                              <span className="flex-1 text-[14.5px] font-bold tabular-nums tracking-wide">{pack.packId}</span>
                              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${pack.source === 'stock' ? 'bg-amber-50 text-amber-700' : 'bg-white text-slate-500 ring-1 ring-slate-200'}`}>{pack.source === 'stock' ? 'Stock' : 'System'}</span>
                              <Icon name="check" className="h-4 w-4 text-emerald-500" strokeWidth={3} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="shrink-0 space-y-2 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
        <button type="button" onClick={cta.go} className="flex h-16 w-full flex-col items-center justify-center rounded-2xl bg-brand-orange text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,0.6)] transition active:scale-[.98]">
          <span className="flex items-center gap-2 text-[19px] font-bold leading-tight">{cta.label}<Icon name="chevronRight" className="h-5 w-5" /></span>
          {cta.sub && <span className="text-[12.5px] font-medium leading-tight text-white/80">{cta.sub}</span>}
        </button>
        {nextStop && readyForMiniHub && <button type="button" onClick={() => navigate('/mini-hub-scan')} className="flex h-12 w-full items-center justify-center rounded-2xl bg-white text-[15px] font-bold text-slate-900 ring-1 ring-slate-300 transition active:scale-[.98] active:bg-slate-50">Drop at hub first</button>}
        {(nextStop || readyForMiniHub) && <button type="button" onClick={() => navigate('/home')} className="flex h-12 w-full items-center justify-center rounded-2xl bg-white text-[15px] font-bold text-slate-900 ring-1 ring-slate-300 transition active:scale-[.98] active:bg-slate-50">See pickup list</button>}
      </div>
    </div>
  )
}
