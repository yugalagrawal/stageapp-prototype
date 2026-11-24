import { useNavigate } from 'react-router-dom'
import { getPickups, EXCEPTION_TYPE, EXCEPTION_LABEL } from '../data/prs'
import BottomNav from '../components/BottomNav'
import MenuButton from '../components/MenuButton'
import Icon from '../components/Icon'

// Pickups on this run that did not go to plan — failed, delayed or needing a reattempt.
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
const rise = (ms) => ({ animation: `scan-rise .45s ${ms}ms cubic-bezier(.2,.8,.3,1) both` })
const TONE = {
  [EXCEPTION_TYPE.CANCELLED]: { icon: 'x', tile: 'bg-rose-50 text-rose-600', pill: 'bg-rose-50 text-rose-700', note: 'bg-rose-50/60 text-rose-900' },
  [EXCEPTION_TYPE.REATTEMPT]: { icon: 'swap', tile: 'bg-slate-100 text-slate-600', pill: 'bg-slate-100 text-slate-700', note: 'bg-slate-50 text-slate-700' },
  [EXCEPTION_TYPE.MISSED]: { icon: 'x', tile: 'bg-rose-50 text-rose-600', pill: 'bg-rose-50 text-rose-700', note: 'bg-rose-50/60 text-rose-900' },
}
const WHAT = [
  [EXCEPTION_TYPE.REATTEMPT, 'Pickup could not happen now, Ops reschedules it'],
  [EXCEPTION_TYPE.CANCELLED, 'You asked Ops to cancel the pickup'],
  [EXCEPTION_TYPE.MISSED, 'Not visited within 2 hours of the slot (set automatically)'],
]

export default function Exceptions() {
  const navigate = useNavigate()
  const flagged = getPickups().filter((p) => p.exception)
  const counts = Object.values(EXCEPTION_TYPE).map((t) => [t, flagged.filter((p) => p.exception.type === t).length]).filter(([, n]) => n > 0)

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[#FBFAF8] px-5 pb-12 pt-2">
          <div className="relative flex items-center gap-3">
            <MenuButton />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[22px] font-extrabold leading-tight tracking-tight">Exceptions</h1>
              <p className="truncate text-[13px] text-slate-500">{flagged.length ? `${flagged.length} on this run` : 'This run is on track'}</p>
            </div>
            {flagged.length > 0 && <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full bg-white px-3 text-[15px] font-extrabold tabular-nums text-rose-600 shadow-soft ring-1 ring-slate-200/70">{flagged.length}</span>}
          </div>
        </div>

        <div className="relative -mt-6 space-y-5 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          {flagged.length === 0 ? (
            <>
              <div className={`${CARD} flex flex-col items-center px-6 py-9 text-center`} style={rise(0)}>
                <span className="relative flex h-24 w-24 items-center justify-center">
                  <span className="absolute inset-0 rounded-full bg-emerald-300/50" style={{ animation: 'scan-ping 2.2s ease-out infinite' }} />
                  <span className="absolute inset-0 rounded-full bg-emerald-300/30" style={{ animation: 'scan-ping 2.2s .7s ease-out infinite' }} />
                  <span className="relative flex h-[84px] w-[84px] items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_16px_32px_-10px_rgba(16,185,129,.7)]" style={{ animation: 'scan-pop .6s ease-out' }}>
                    <svg viewBox="0 0 24 24" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" strokeDasharray="34" style={{ animation: 'scan-tick .55s .3s ease-out both' }} /></svg>
                  </span>
                </span>
                <p className="mt-5 text-[22px] font-extrabold tracking-tight">All clear</p>
                <p className="mt-1.5 max-w-[260px] text-[15px] leading-snug text-slate-500">No problems reported on this run.</p>
              </div>
              <div style={rise(150)}>
                <h2 className="mb-3 text-[18px] font-extrabold tracking-tight">Shows up here</h2>
                <div className="space-y-2.5">
                  {WHAT.map(([t, text], i) => (
                    <div key={t} className={`${CARD} flex items-center gap-3.5 p-3.5`} style={rise(220 + i * 80)}>
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONE[t].tile}`}><Icon name={TONE[t].icon} className="h-5 w-5" strokeWidth={2.4} /></span>
                      <span className="min-w-0">
                        <span className="block text-[15.5px] font-extrabold leading-tight tracking-tight">{EXCEPTION_LABEL[t]}</span>
                        <span className="block text-[13px] leading-snug text-slate-500">{text}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap gap-2" style={rise(0)}>
                {counts.map(([t, n]) => <span key={t} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-bold ${TONE[t].pill}`}><Icon name={TONE[t].icon} className="h-3.5 w-3.5" strokeWidth={2.6} />{n} {EXCEPTION_LABEL[t]}</span>)}
              </div>
              <div className="space-y-3">
                {flagged.map((pu, i) => {
                  const t = TONE[pu.exception.type] || TONE.other
                  return (
                    <button key={pu.id} onClick={() => navigate(`/pickup/${pu.id}`)} className={`${CARD} block w-full p-4 text-left transition active:bg-slate-50`} style={rise(80 + i * 90)}>
                      <div className="flex items-center gap-3.5">
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${t.tile}`}><Icon name={t.icon} className="h-5 w-5" strokeWidth={2.4} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[17px] font-extrabold leading-tight tracking-tight">{pu.client}</span>
                          <span className="block truncate text-[13px] text-slate-500">{pu.id} · Stop {pu.sequence} · {pu.exception.at}</span>
                        </span>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold ${t.pill}`}>{EXCEPTION_LABEL[pu.exception.type]}</span>
                      </div>
                      {(pu.exception.reasonLabel || pu.exception.note || pu.exception.when) && (
                        <div className={`mt-3 rounded-2xl px-3.5 py-2.5 text-[14px] leading-snug ${t.note}`}>
                          {pu.exception.reasonLabel && <p className="font-bold">{pu.exception.reasonLabel}</p>}
                          {pu.exception.when && <p>{`Come back: ${pu.exception.when}`}</p>}
                          {pu.exception.note && <p>{pu.exception.note}</p>}
                          {pu.exception.photo && <p className="mt-1 flex items-center gap-1.5 text-[12.5px] font-semibold opacity-80"><Icon name="camera" className="h-3.5 w-3.5" strokeWidth={2.2} />Photo attached</p>}
                        </div>
                      )}
                      <span className="mt-3 flex items-center justify-end gap-0.5 text-[13.5px] font-bold text-brand-orange-dark">View pickup<Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.6} /></span>
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
