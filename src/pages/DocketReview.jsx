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
  const [showPacks, setShowPacks] = useState(false)
  if (!pickup) return null

  // Next actionable stop in route order, so the primary action moves on to the run.
  const nextStop = getPickups().find((p) => p.id !== id && p.status !== PICKUP_STATUS.PICKED_UP && p.status !== PICKUP_STATUS.REACHED_MINI_HUB)
  const readyForMiniHub = isReadyForMiniHub()
  const dockets = (pickup.dockets || []).filter(Boolean)
  const cta = nextStop ? { label: `Go to stop ${nextStop.sequence}`, sub: nextStop.client, go: () => navigate(`/pickup/${nextStop.id}`) }
    : readyForMiniHub ? { label: 'Continue to Mini Hub drop', go: () => navigate('/mini-hub-scan') }
    : { label: 'Back to pickups', go: () => navigate('/home') }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_90%_at_50%_0%,#FFFFFF_0%,#ECFDF5_40%,#D1FAE5_100%)] px-5 pb-14 pt-10 text-center">
          <div className="pointer-events-none absolute inset-0 opacity-[.14]" style={{ backgroundImage: 'radial-gradient(#10B981 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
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
            <h2 className="mb-3 text-[18px] font-extrabold tracking-tight">Dockets <span className="text-[14px] font-semibold text-slate-400">{dockets.length}</span></h2>
            <div className="space-y-2.5">
              {dockets.map((d, i) => (
                <div key={i} className={`${CARD} flex items-center gap-3.5 p-4`} style={rise(620 + i * 90)}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Icon name="check" className="h-5 w-5" strokeWidth={2.6} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{(d.consignee?.name || '').split(',')[0] || 'Consignee'}</span>
                    <span className="block truncate text-[13px] tabular-nums text-slate-500">{fmtDocket(d.docketNumber)} · {d.packagesCount} pkg · all scanned</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={rise(760)}>
            <button type="button" onClick={() => setShowPacks((v) => !v)} className="flex w-full items-center justify-between py-1 text-left">
              <span className="text-[18px] font-extrabold tracking-tight">Pack IDs <span className="text-[14px] font-semibold text-slate-400">{pickup.packs.length}</span></span>
              <Icon name="chevronDown" className={`h-5 w-5 text-slate-400 transition-transform ${showPacks ? 'rotate-180' : ''}`} strokeWidth={2.4} />
            </button>
            {showPacks && (
              <div className="mt-2 flex flex-wrap gap-2">
                {pickup.packs.map((pack, i) => (
                  <span key={pack.packId} className="rounded-full bg-slate-100 px-3 py-1.5 text-[12.5px] font-bold tabular-nums text-slate-700 ring-1 ring-slate-200" style={{ animation: `scan-pop .35s ${Math.min(i, 20) * 25}ms ease-out both` }}>{pack.packId}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="shrink-0 space-y-2 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
        <button type="button" onClick={cta.go} className="flex h-16 w-full flex-col items-center justify-center rounded-2xl bg-brand-orange text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]">
          <span className="flex items-center gap-2 text-[19px] font-bold leading-tight">{cta.label}<Icon name="chevronRight" className="h-5 w-5" /></span>
          {cta.sub && <span className="text-[12.5px] font-medium leading-tight text-white/80">{cta.sub}</span>}
        </button>
        {(nextStop || readyForMiniHub) && <button type="button" onClick={() => navigate('/home')} className="flex h-12 w-full items-center justify-center rounded-2xl bg-white text-[15px] font-bold text-slate-900 ring-1 ring-slate-300 transition active:scale-[.98] active:bg-slate-50">Back to pickups</button>}
      </div>
    </div>
  )
}
