import { useNavigate, useParams } from 'react-router-dom'
import { getPartner } from '../../data/session'
import Icon from '../../components/Icon'
import { Avatar } from '../../components/ui'
import { getDriversWithRuns } from './shared'
import { getPartnerVehicles } from './vehiclesMock'
import { FLEET, fleetState } from './fleetStatus'

// Driver profile (from My Fleet): contact, vehicle, and the run they are on right now.
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
const RUN_STATE = { not_started: 'Not started', in_progress: 'In progress', completed: 'Completed' }

export default function DriverProfile() {
  const navigate = useNavigate()
  const { id } = useParams()
  const me = getPartner()
  const drivers = getDriversWithRuns(me.partnerId)
  const d = drivers.find((x) => x.driverId === id)
  if (!d) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-[16px] font-bold">Driver not found</p>
        <button onClick={() => navigate('/drivers')} className="rounded-full bg-brand-orange px-5 py-2.5 text-[14px] font-semibold text-white">Back to My Fleet</button>
      </div>
    )
  }
  const fs = fleetState(d)
  const st = FLEET[fs]
  const vehicle = getPartnerVehicles(me.partnerId, drivers).find((v) => v.plate === d.vehicle)
  const run = d.prs
  const left = run ? run.total - run.done : 0
  const summary = fs === 'off' ? 'Off duty right now' : fs === 'free' ? 'Waiting for work' : fs === 'running' ? 'On a run' : 'Ready to start'

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center justify-between">
            <button onClick={() => navigate(-1)} aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
            <h1 className="text-[17px] font-extrabold tracking-tight">Driver</h1>
            <span className="w-11" />
          </div>
          <div className="relative mt-4 flex items-center gap-4">
            <Avatar name={d.name} size={`h-[72px] w-[72px] !text-[26px] ring-[3px] ring-offset-2 ${st.ring}`} />
            <div className="min-w-0">
              <p className="truncate text-[23px] font-extrabold leading-tight tracking-tight">{d.name}</p>
              <span className="mt-1.5 inline-block rounded-md border border-slate-800/25 bg-[#FFE45C] px-2 py-0.5 text-[12.5px] font-extrabold tracking-[0.08em] text-slate-900">{d.vehicle}</span>
              <div className="mt-2">
                {fs === 'off' ? <span className="text-[22px] leading-none" role="img" aria-label="Off duty">😴</span> : <span className={`rounded-full px-3 py-1 text-[12px] font-bold ${st.pill}`}>{st.label}</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="relative -mt-6 rounded-t-[32px] bg-white px-5 pb-10 pt-6">
          <a href={`tel:${d.mobile}`} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[15px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,.55)] transition active:scale-[.98]"><Icon name="phone" className="h-5 w-5" strokeWidth={2.2} />Call {d.name.split(' ')[0]}</a>

          <section className="mt-7">
            <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Right now</h2>
            {run ? (
              <button onClick={() => navigate(`/prs/${run.id}`)} className={`${CARD} block w-full p-4 text-left transition active:scale-[0.99]`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[18px] font-extrabold leading-tight tracking-tight">{run.id}</p>
                    <p className="mt-0.5 truncate text-[13px] text-slate-500">{run.hubName}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold ${run.state === 'in_progress' ? 'bg-orange-50 text-brand-orange-dark' : 'bg-slate-100 text-slate-600'}`}>{RUN_STATE[run.state]}</span>
                </div>
                <div className="mt-4 flex gap-1.5">
                  {Array.from({ length: run.total }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < run.done ? 'bg-emerald-500' : run.state === 'in_progress' ? 'bg-orange-200' : 'bg-slate-200'}`} />)}
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[12.5px] text-slate-500">
                  <span><b className="text-[13px] font-extrabold text-brand-navy">{run.done}/{run.total}</b> pickups done · {left} left</span>
                  <span className="flex items-center font-bold text-brand-orange-dark">Open <Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.4} /></span>
                </div>
              </button>
            ) : (
              <div className={`${CARD} flex items-center gap-3.5 p-4`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><Icon name="list" className="h-5 w-5" strokeWidth={1.9} /></span>
                <div>
                  <p className="text-[15.5px] font-bold">No run assigned</p>
                  <p className="text-[12.5px] text-slate-500">{summary}</p>
                </div>
              </div>
            )}
          </section>

          <section className="mt-7">
            <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Contact</h2>
            <div className={`${CARD} flex divide-x divide-slate-100 overflow-hidden`}>
              {[['phone', 'Mobile', d.mobile], ['mail', 'Email', d.email]].filter(([, , v]) => v).map(([icon, label, value]) => (
                <div key={label} className="min-w-0 flex-1 p-3.5">
                  <span className="flex items-center gap-1.5 text-[12px] font-medium text-slate-500"><Icon name={icon} className="h-4 w-4 text-brand-orange" strokeWidth={2} />{label}</span>
                  <span className="mt-1 block break-words text-[14.5px] font-bold leading-snug">{value}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-7">
            <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Vehicle</h2>
            <div className={`${CARD} flex items-center gap-3.5 p-4`}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="truck" className="h-6 w-6" /></span>
              <div>
                <p className="text-[16px] font-bold leading-tight">{d.vehicle}</p>
                <p className="text-[12.5px] text-slate-500">{vehicle?.type || 'Truck'}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
