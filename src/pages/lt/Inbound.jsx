import { useNavigate } from 'react-router-dom'
import { getSession } from '../../data/session'
import { getAllDrops, dropTotals, DROP_STAGE } from '../../data/prs'
import { dropVehicle, minsSince, clock } from '../../data/ltTeam'
import LtFrame, { CARD, useTick } from '../../components/LtFrame'
import Icon from '../../components/Icon'

// Vehicles bringing parcels to this hub: waiting to unload first, then those still on the way.
export default function Inbound() {
  const navigate = useNavigate()
  useTick()
  const hub = getSession()?.hub
  const mine = getAllDrops().filter((d) => !hub || d.hubName === hub)
  const waiting = mine.filter((d) => d.stage === DROP_STAGE.ARRIVED).sort((a, b) => a.arrivedAt - b.arrivedAt)
  const onWay = mine.filter((d) => d.stage === DROP_STAGE.ON_WAY)

  const row = (d, arrived) => {
    const v = dropVehicle(d)
    const t = dropTotals(d)
    const m = arrived ? minsSince(d.arrivedAt) : 0
    return (
      <div key={d.id} className={`${CARD} p-4`}>
        <div className="flex items-center gap-3.5">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${arrived ? 'bg-orange-50 text-brand-orange' : 'bg-slate-100 text-slate-500'}`}><Icon name="truck" className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-extrabold leading-tight tracking-tight">{v.plate}</p>
            <p className="truncate text-[12.5px] font-medium text-slate-500">{v.partner} · {v.driver}</p>
          </div>
          {arrived && <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold ${m >= 20 ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' : 'bg-slate-100 text-slate-600'}`}>{m} min</span>}
        </div>
        <p className="mt-2.5 text-[13.5px] text-slate-500">{d.pickupIds.length} {d.pickupIds.length === 1 ? 'pickup' : 'pickups'} · {t.parcels} parcels{t.kg ? ` · ${t.kg} kg` : ''}{arrived ? ` · arrived ${clock(d.arrivedAt)}` : ' · on the way'}</p>
        {arrived ? (
          <button onClick={() => navigate(`/lt/unload/${d.id}`)} className="mt-3.5 flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-brand-orange text-[16px] font-bold text-white active:scale-[.98]">Start unloading<Icon name="chevronRight" className="h-5 w-5" /></button>
        ) : (
          v.phone && <a href={`tel:${v.phone}`} className="mt-3.5 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[14.5px] font-bold text-slate-800 ring-1 ring-slate-300 active:bg-slate-50"><Icon name="phone" className="h-4 w-4" strokeWidth={2.2} />Call driver</a>
        )}
      </div>
    )
  }

  return (
    <LtFrame title="Inbound" subtitle={hub} back>
      <h2 className="mb-3 mt-1 flex items-baseline gap-2 text-[18px] font-extrabold tracking-tight">Waiting to unload<span className="text-[14px] font-semibold text-slate-400">{waiting.length}</span></h2>
      {waiting.length ? <div className="space-y-3">{waiting.map((d) => row(d, true))}</div> : <div className={`${CARD} px-6 py-8 text-center text-[14px] text-slate-500`}>No vehicle is waiting right now.</div>}
      <h2 className="mb-3 mt-7 flex items-baseline gap-2 text-[18px] font-extrabold tracking-tight">On the way<span className="text-[14px] font-semibold text-slate-400">{onWay.length}</span></h2>
      {onWay.length ? <div className="space-y-3">{onWay.map((d) => row(d, false))}</div> : <div className={`${CARD} px-6 py-8 text-center text-[14px] text-slate-500`}>No vehicle is coming right now.</div>}
    </LtFrame>
  )
}
