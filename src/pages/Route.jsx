import { useNavigate } from 'react-router-dom'
import { getPickups, getActivePrs, isReadyForMiniHub, isPickupDone, PICKUP_STATUS } from '../data/prs'
import BottomNav from '../components/BottomNav'
import MenuButton from '../components/MenuButton'
import Icon from '../components/Icon'
import { plainStatus, slotShort, workOf } from './pickupHelpers'

// The driver's stops in order — pickups (PRS), deliveries (DRS) or manifest hubs (long haul).
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'

function pinColor(p, isCurrent) {
  if (p.exception) return '#E11D48'
  if (isPickupDone(p)) return '#059669'
  if (isCurrent || p.status !== PICKUP_STATUS.PENDING) return '#D94F1C'
  return '#94A3B8'
}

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
  const pathD = pickups.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.mapX} ${p.mapY}`).join(' ')
  const allDone = !current

  return shell(
    <>
      {hero(
        prs.hubName,
        <span className="shrink-0 rounded-full bg-white px-3.5 py-2 text-[13px] font-bold shadow-soft ring-1 ring-slate-200/70">{doneCount}<span className="font-semibold text-slate-400"> of {total} done</span></span>,
      )}

      <div className="relative -mt-6 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
        {/* schematic map — pins in sequence */}
        <div className={`${CARD} overflow-hidden`}>
          <div className="relative bg-orange-50/40" style={{ aspectRatio: '10 / 8' }}>
            <svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
              <g transform="translate(0 4) scale(.94 .66) translate(3 0)">
                <path d={pathD} fill="none" stroke="#D94F1C" strokeOpacity=".45" strokeWidth="1" strokeDasharray="3 2.5" strokeLinecap="round" />
                {pickups.map((p) => {
                  const cur = p.id === current?.id
                  return (
                    <g key={p.id} onClick={() => navigate(`/pickup/${p.id}`)} className="cursor-pointer">
                      {cur && <circle cx={p.mapX} cy={p.mapY} r="7" fill="#D94F1C" fillOpacity=".18" />}
                      <circle cx={p.mapX} cy={p.mapY} r="4.4" fill={pinColor(p, cur)} stroke="white" strokeWidth="1.2" />
                      <text x={p.mapX} y={p.mapY + 1.5} textAnchor="middle" fontSize="4.4" fontWeight="700" fill="white">{p.sequence}</text>
                    </g>
                  )
                })}
              </g>
            </svg>
          </div>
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
