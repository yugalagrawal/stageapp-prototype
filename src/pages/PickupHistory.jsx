import { useNavigate } from 'react-router-dom'
import { getPickups, isPickupDone } from '../data/prs'
import { fmtDocket } from '../data/docketKit'
import { plainStatus } from './pickupHelpers'
import BottomNav from '../components/BottomNav'
import MenuButton from '../components/MenuButton'
import Icon from '../components/Icon'

// Pickups finished today, newest design: peach hero, a summary card, one card per completed pickup.
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
const rise = (ms) => ({ animation: `scan-rise .45s ${ms}ms cubic-bezier(.2,.8,.3,1) both` })
const kgOf = (p) => Math.round((p.dockets || []).filter(Boolean).reduce((n, d) => n + (d.actualWeightKg || 0), 0) || p.actualWeightKg || 0)

export default function PickupHistory() {
  const navigate = useNavigate()
  const completed = getPickups().filter(isPickupDone)
  const pkgs = completed.reduce((n, p) => n + (p.packagesCount || 0), 0)
  const kg = completed.reduce((n, p) => n + kgOf(p), 0)

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center gap-3">
            <MenuButton />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[22px] font-extrabold leading-tight tracking-tight">History</h1>
              <p className="truncate text-[13px] text-slate-500">Completed today</p>
            </div>
          </div>
        </div>

        <div className="relative -mt-6 space-y-5 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          {completed.length === 0 ? (
            <div className={`${CARD} flex flex-col items-center px-6 py-10 text-center`} style={rise(0)}>
              <span className="relative flex h-24 w-24 items-center justify-center">
                <span className="absolute inset-0 rounded-full bg-orange-200/50" style={{ animation: 'scan-ping 2.4s ease-out infinite' }} />
                <span className="relative flex h-[84px] w-[84px] items-center justify-center rounded-full bg-orange-50 text-brand-orange ring-1 ring-orange-100" style={{ animation: 'scan-pop .6s ease-out' }}>
                  <Icon name="history" className="h-10 w-10" strokeWidth={1.8} />
                </span>
              </span>
              <p className="mt-5 text-[22px] font-extrabold tracking-tight">Nothing yet</p>
              <p className="mt-1.5 max-w-[250px] text-[15px] leading-snug text-slate-500">Pickups you finish today will show up here.</p>
            </div>
          ) : (
            <>
              <div className={`${CARD} grid grid-cols-3 divide-x divide-slate-100 py-4`} style={rise(0)}>
                {[['Pickups', completed.length], ['Packages', pkgs], ['Weight', `${kg} kg`]].map(([k, v]) => (
                  <div key={k} className="px-3 text-center">
                    <p className="text-[24px] font-extrabold leading-none tracking-tight tabular-nums">{v}</p>
                    <p className="mt-1.5 text-[11.5px] font-bold uppercase tracking-wider text-slate-400">{k}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-3">
                {completed.map((pu, i) => {
                  const n = (pu.dockets || []).filter(Boolean).length
                  const st = plainStatus(pu)
                  return (
                    <button key={pu.id} onClick={() => navigate(`/pickup/${pu.id}`)} className={`${CARD} block w-full p-4 text-left transition active:bg-slate-50`} style={rise(90 + i * 80)}>
                      <div className="flex items-center gap-3.5">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Icon name="check" className="h-5 w-5" strokeWidth={2.6} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[17px] font-extrabold leading-tight tracking-tight">{pu.client}</span>
                          <span className="block truncate text-[13px] tabular-nums text-slate-500">{pu.id} · {n > 1 ? `${n} dockets` : fmtDocket(pu.docketNumber)}</span>
                        </span>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold ${st.pill}`}>{st.label}</span>
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        {[['box', `${pu.packagesCount || 0} pkg`], ['tag', `${kgOf(pu)} kg`]].map(([icon, t]) => (
                          <span key={t} className="flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-1.5 text-[13px] font-bold text-brand-navy ring-1 ring-slate-200"><Icon name={icon} className="h-3.5 w-3.5 text-slate-500" strokeWidth={2.2} />{t}</span>
                        ))}
                        <span className="ml-auto flex items-center gap-0.5 text-[13.5px] font-bold text-brand-orange-dark">View<Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.6} /></span>
                      </div>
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
