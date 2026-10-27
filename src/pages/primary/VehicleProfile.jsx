import { useNavigate, useParams } from 'react-router-dom'
import { getPartner } from '../../data/session'
import Icon from '../../components/Icon'
import { Avatar } from '../../components/ui'
import { getDriversWithRuns } from './shared'
import { CAPACITY, getPartnerVehicles, getTracking } from './vehiclesMock'
import { FLEET, fleetState } from './fleetStatus'
import VehicleImage from './VehicleImage'

// Vehicle profile (from My Fleet > Vehicles): details, who drives it, and the work it has right now.
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
const RUN_STATE = { not_started: 'Not started', in_progress: 'In progress', completed: 'Completed' }

export default function VehicleProfile() {
  const navigate = useNavigate()
  const { plate } = useParams()
  const me = getPartner()
  const drivers = getDriversWithRuns(me.partnerId)
  const v = getPartnerVehicles(me.partnerId, drivers).find((x) => x.plate === decodeURIComponent(plate))
  if (!v) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-[16px] font-bold">Vehicle not found</p>
        <button onClick={() => navigate('/drivers')} className="rounded-full bg-brand-orange px-5 py-2.5 text-[14px] font-semibold text-white">Back to My Fleet</button>
      </div>
    )
  }
  const d = v.driver
  const run = d?.prs
  const t = getTracking(v.plate)
  const left = run ? run.total - run.done : 0
  const status = !d ? { label: 'No driver', pill: 'bg-slate-100 text-slate-600' } : run ? { label: 'On a trip', pill: 'bg-orange-50 text-brand-orange-dark' } : { label: 'Idle', pill: 'bg-amber-50 text-amber-700' }
  const fs = d ? fleetState(d) : null

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center justify-between">
            <button onClick={() => navigate(-1)} aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
            <h1 className="text-[17px] font-extrabold tracking-tight">Vehicle</h1>
            <span className="w-11" />
          </div>
          <div className="relative mt-4 flex items-center gap-4">
            <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[24px] bg-gradient-to-br from-brand-orange-light to-brand-orange text-white shadow-[0_12px_24px_-10px_rgba(217,79,28,.7)]"><Icon name="truck" className="h-9 w-9" strokeWidth={1.8} /></span>
            <div className="min-w-0">
              <span className="inline-block rounded-md border border-slate-800/25 bg-[#FFE45C] px-2.5 py-1 text-[16px] font-extrabold tracking-[0.08em] text-slate-900">{v.plate}</span>
              <p className="mt-1.5 text-[14px] text-slate-500">{v.type}</p>
              <span className={`mt-1.5 inline-block rounded-full px-3 py-1 text-[12px] font-bold ${status.pill}`}>{status.label}</span>
            </div>
          </div>
        </div>

        <div className="relative -mt-6 rounded-t-[32px] bg-white px-5 pb-10 pt-6">
          <section>
            <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Driver</h2>
            {d ? (
              <button onClick={() => navigate(`/drivers/${d.driverId}`)} className={`${CARD} flex w-full items-center gap-3.5 p-4 text-left transition active:scale-[0.99]`}>
                <Avatar name={d.name} size={`h-12 w-12 ring-[3px] ring-offset-2 ${FLEET[fs].ring}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16.5px] font-bold leading-tight">{d.name}</span>
                  <span className="block text-[12.5px] text-slate-500">{d.mobile}</span>
                </span>
                {fs === 'off' ? <span className="text-[22px] leading-none" role="img" aria-label="Off duty">😴</span> : <span className={`rounded-full px-3 py-1.5 text-[12px] font-bold ${FLEET[fs].pill}`}>{FLEET[fs].label}</span>}
                <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" />
              </button>
            ) : (
              <div className={`${CARD} flex items-center gap-3.5 p-4`}>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-400"><Icon name="user" className="h-5 w-5" /></span>
                <span className="flex-1"><span className="block text-[15.5px] font-bold text-red-600">No driver yet</span><span className="block text-[12.5px] text-slate-500">Add a driver to use this vehicle</span></span>
                <button onClick={() => navigate('/drivers/new')} className="shrink-0 rounded-full bg-brand-orange px-4 py-2 text-[13px] font-semibold text-white active:scale-95">Add driver</button>
              </div>
            )}
          </section>

          <section className="mt-7">
            <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Assigned work</h2>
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
                  <p className="text-[15.5px] font-bold">No work assigned</p>
                  <p className="text-[12.5px] text-slate-500">{d ? 'This vehicle is idle right now' : 'Needs a driver before it can take work'}</p>
                </div>
              </div>
            )}
          </section>

          <section className="mt-7">
            <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Vehicle details</h2>
            <div className={`${CARD} overflow-hidden`}>
              <div className="flex items-center justify-center bg-gradient-to-b from-orange-50/70 to-white px-4 pb-2 pt-4">
                <VehicleImage type={v.type} className="h-[112px] w-full max-w-[300px]" />
              </div>
              <div className="flex divide-x divide-t divide-slate-100 border-t border-slate-100">
                <div className="min-w-0 flex-1 px-4 py-3"><p className="text-[11.5px] font-medium text-slate-500">Type</p><p className="mt-0.5 text-[14.5px] font-bold">{v.type}</p></div>
                <div className="min-w-0 flex-1 px-4 py-3"><p className="text-[11.5px] font-medium text-slate-500">Capacity</p><p className="mt-0.5 text-[14.5px] font-bold">{CAPACITY[v.type] || '—'}</p></div>
              </div>
              <div className="border-t border-slate-100 px-4 py-3">
                <p className="text-[11.5px] font-medium text-slate-500">{t.source === 'gps' ? 'Live location' : 'Last activity'}</p>
                <p className="mt-0.5 text-[14.5px] font-bold">{t.place}</p>
                <p className="text-[12px] text-slate-500">{t.source === 'gps' ? `GPS · updated ${t.ago} ago` : `${t.ago} ago`}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
