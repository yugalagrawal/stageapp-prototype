import { useNavigate } from 'react-router-dom'
import { getPickups, getActivePrs, isReadyForMiniHub, isPickupDone } from '../data/prs'
import BottomNav from '../components/BottomNav'
import MenuButton from '../components/MenuButton'
import Icon from '../components/Icon'
import { MapArt } from './primary/FleetMap'
import { plainStatus, slotShort, workOf } from './pickupHelpers'

// The driver's stops in order — pickups (PRS), deliveries (DRS) or manifest hubs (long haul).
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'

export default function RoutePage() {
  const navigate = useNavigate()
  const prs = getActivePrs()
  const pickups = getPickups()
  const work = workOf(prs)

  const shell = (inner) => (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">{inner}</div>
      <BottomNav />
    </div>
  )

  const hero = (subtitle, right) => (
    <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
      <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
      <div className="relative flex items-center gap-3">
        <MenuButton />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[22px] font-extrabold leading-tight tracking-tight">{work.seq}</h1>
          <p className="truncate text-[13px] text-slate-500">{subtitle}</p>
        </div>
        {right}
      </div>
    </div>
  )

  if (!prs || !pickups.length) {
    return shell(
      <>
        {hero('Nothing assigned yet')}
        <div className="relative -mt-6 rounded-t-[32px] bg-white px-5 pb-8 pt-8">
          <div className={`${CARD} flex flex-col items-center px-6 py-12 text-center`}>
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-orange-50 text-brand-orange"><Icon name="route" className="h-9 w-9" strokeWidth={1.7} /></span>
            <p className="mt-5 text-[20px] font-extrabold tracking-tight">No stops yet</p>
            <p className="mt-2 text-[15px] leading-snug text-slate-500">Your stops will be listed here once a trip is assigned.</p>
          </div>
        </div>
      </>,
    )
  }

  const total = pickups.length
  const doneCount = pickups.filter(isPickupDone).length
  const current = pickups.find((p) => !isPickupDone(p))
  // pin positions as 10–90 % of the map (stored mapX/mapY run 0–~110)
  const maxY = Math.max(100, ...pickups.map((p) => p.mapY))
  const pts = pickups.map((p) => ({ x: 10 + (p.mapX / 100) * 80, y: 16 + (p.mapY / maxY) * 70 }))
  const pathD = pts.map((q, i) => `${i === 0 ? 'M' : 'L'} ${q.x} ${q.y}`).join(' ')
  const hubPt = { x: 86, y: 90 } // reporting hub: where the route ends
  const hubD = `M ${pts[pts.length - 1].x} ${pts[pts.length - 1].y} L ${hubPt.x} ${hubPt.y}`
  const allDone = !current

  return shell(
    <>
      {hero(
        prs.hubName,
        <span className="shrink-0 rounded-full bg-white px-3.5 py-2 text-[13px] font-bold shadow-soft ring-1 ring-slate-200/70">{doneCount}<span className="font-semibold text-slate-400"> of {total} done</span></span>,
      )}

      <div className="relative -mt-6 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
        <p className="mb-3 text-center text-[12.5px] font-medium text-slate-500">It's a recommendation only, you can follow any sequence.</p>

        {/* map-style view — pins in sequence */}
        <div className={`${CARD} relative h-[300px] overflow-hidden`}>
          <MapArt />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <path d={pathD} fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <path d={pathD} fill="none" stroke="#D94F1C" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <path d={hubD} fill="none" stroke="#0F1B3D" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {/* reporting hub */}
          <span className="absolute -ml-[19px] -translate-y-full" style={{ left: `${hubPt.x}%`, top: `${hubPt.y}%`, zIndex: 15 }}>
            <span className="relative flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-brand-navy text-white ring-[3px] ring-white shadow-[0_6px_14px_-4px_rgba(15,27,61,.55)]"><Icon name="pin" className="h-[18px] w-[18px]" strokeWidth={2.2} /></span>
            <span className="mx-auto -mt-[3px] block h-0 w-0 border-x-[6px] border-t-[8px] border-x-transparent border-t-brand-navy" />
            <span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-brand-navy shadow-soft">Hub</span>
          </span>
          {/* you */}
          <span className="absolute -ml-3 -mt-3" style={{ left: `${pts[0].x - 9}%`, top: `${pts[0].y + 10}%` }}>
            <span className="absolute inset-0 animate-ping rounded-full bg-brand-navy opacity-25" />
            <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-brand-navy ring-[3px] ring-white shadow-[0_4px_10px_-2px_rgba(15,27,61,.6)]"><Icon name="truck" className="h-3.5 w-3.5 text-white" strokeWidth={2.2} /></span><span className="absolute left-1/2 top-full mt-1 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-brand-navy shadow-soft">You</span>
          </span>
          {pickups.map((p, i) => {
            const cur = p.id === current?.id
            const done = isPickupDone(p)
            return (
              <button key={p.id} onClick={() => navigate(`/pickup/${p.id}`)} aria-label={`Stop ${p.sequence}`} className="absolute -ml-[17px] -translate-y-full transition active:scale-90" style={{ left: `${pts[i].x}%`, top: `${pts[i].y}%`, zIndex: cur ? 20 : 10 }}>
                {cur && <span className="absolute -inset-1 top-0 h-[34px] animate-ping rounded-full bg-brand-orange opacity-25" />}
                <span className={`relative flex h-[34px] w-[34px] items-center justify-center rounded-full text-[14px] font-extrabold text-white ring-[3px] ring-white shadow-[0_6px_14px_-4px_rgba(15,27,61,.55)] ${done ? 'bg-emerald-600' : p.exception ? 'bg-rose-500' : cur ? 'bg-brand-orange' : 'bg-slate-500'}`}>
                  {done ? <Icon name="check" className="h-4 w-4" strokeWidth={3} /> : p.sequence}
                </span>
                <span className={`mx-auto -mt-[3px] block h-0 w-0 border-x-[6px] border-t-[8px] border-x-transparent ${done ? 'border-t-emerald-600' : p.exception ? 'border-t-rose-500' : cur ? 'border-t-brand-orange' : 'border-t-slate-500'}`} />
              </button>
            )
          })}
        </div>

        {/* stops in order */}
        <ol className="mt-6">
          {pickups.map((p) => {
            const done = isPickupDone(p)
            const cur = p.id === current?.id
            const st = plainStatus(p)
            return (
              <li key={p.id} className="relative flex gap-3.5 pb-3">
                <span className={`absolute left-[19px] top-10 bottom-0 w-0.5 ${done ? 'bg-emerald-200' : 'bg-slate-200'}`} />
                <span className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold ${done ? 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200' : cur ? 'bg-brand-orange text-white shadow-[0_8px_18px_-6px_rgba(217,79,28,.7)]' : 'bg-slate-100 text-slate-500'}`}>
                  {done ? <Icon name="check" className="h-5 w-5" strokeWidth={2.6} /> : p.sequence}
                </span>
                <button onClick={() => navigate(`/pickup/${p.id}`)} className={`min-w-0 flex-1 text-left ${CARD} p-4 transition active:scale-[.99] ${cur ? '!border-brand-orange/50 ring-1 ring-brand-orange/30' : ''}`}>
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0 text-[17px] font-extrabold leading-tight tracking-tight">{p.client}</span>
                    {cur && <span className="shrink-0 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-orange">Next</span>}
                  </span>
                  <span className="mt-1 line-clamp-1 block text-[13.5px] text-slate-500">{p.address}</span>
                  <span className="mt-2.5 flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold ${st.pill}`}><span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />{st.label}</span>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-slate-500"><Icon name="clock" className="h-3.5 w-3.5" />{slotShort(p.slot)}</span>
                  </span>
                </button>
              </li>
            )
          })}

          {/* end of the route: the hub */}
          <li className="relative flex gap-3.5">
            <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-navy text-white"><Icon name="pin" className="h-5 w-5" strokeWidth={2} /></span>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-[17px] font-extrabold leading-tight tracking-tight">{prs.hubName}</p>
              <p className="mt-0.5 text-[13.5px] text-slate-500">Reporting hub · drop everything here</p>
            </div>
          </li>
        </ol>

        {allDone && isReadyForMiniHub() && (
          <button onClick={() => navigate('/mini-hub-scan')} className="mt-6 flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]">
            Drop at Hub<Icon name="chevronRight" className="h-6 w-6" />
          </button>
        )}
      </div>
    </>,
  )
}
