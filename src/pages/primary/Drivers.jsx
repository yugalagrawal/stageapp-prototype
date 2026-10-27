import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPartner } from '../../data/session'
import PrimaryNav from '../../components/PrimaryNav'
import HeaderActions from '../../components/HelpCentre'
import MenuButton from '../../components/MenuButton'
import Icon from '../../components/Icon'
import { Avatar } from '../../components/ui'
import { getDriversWithRuns } from './shared'
import { getPartnerVehicles } from './vehiclesMock'
import { FLEET, fleetState } from './fleetStatus'

// My Fleet — drivers and vehicles of the partner, in the Home/Trips language.
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'

export default function Drivers() {
  const navigate = useNavigate()
  const me = getPartner()
  const [tab, setTab] = useState('drivers') // drivers | vehicles
  const [duty, setDuty] = useState('all') // all | on | off
  const [q, setQ] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)

  const drivers = getDriversWithRuns(me.partnerId).map((d) => ({ ...d, fs: fleetState(d) }))
  const vehicles = getPartnerVehicles(me.partnerId, drivers)
  const term = q.trim().toLowerCase().replace(/\s+/g, '')
  const has = (...vals) => !term || vals.some((v) => (v || '').toLowerCase().replace(/\s+/g, '').includes(term))

  const onCount = drivers.filter((d) => d.onDuty).length
  const shownDrivers = drivers
    .filter((d) => (duty === 'all' ? true : duty === 'on' ? d.onDuty : !d.onDuty))
    .filter((d) => has(d.name, d.vehicle, d.mobile))
    .sort((a, b) => FLEET[a.fs].rank - FLEET[b.fs].rank)
  const shownVehicles = vehicles
    .filter((v) => has(v.plate, v.type, v.driver?.name))
    .sort((a, b) => Number(!!a.driver) - Number(!!b.driver))

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <MenuButton />
              <div>
                <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">My Fleet</h1>
                <p className="text-[13px] font-medium text-slate-500">{drivers.length} drivers · {vehicles.length} vehicles</p>
              </div>
            </div>
            <HeaderActions />
          </div>
          <div className="relative mt-4 flex items-center gap-2">
          <div className="flex min-w-0 flex-1 rounded-2xl bg-white/70 p-1 ring-1 ring-orange-100 backdrop-blur">
            {[['drivers', 'Drivers', drivers.length], ['vehicles', 'Vehicles', vehicles.length]].map(([k, label, n]) => (
              <button key={k} onClick={() => setTab(k)} className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-[14px] font-bold transition ${tab === k ? 'bg-brand-orange text-white shadow-[0_8px_18px_-8px_rgba(217,79,28,.7)]' : 'text-slate-500'}`}>
                {label}<span className={`flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${tab === k ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-500'}`}>{n}</span>
              </button>
            ))}
          </div>
            <button onClick={() => navigate('/coming-soon?title=Teams&text=Group%20your%20drivers%20by%20area%20or%20hub.&icon=users')} className="flex h-[46px] shrink-0 items-center gap-1.5 rounded-2xl bg-white px-3.5 text-[13.5px] font-bold text-brand-orange-dark shadow-soft ring-1 ring-orange-100 transition active:scale-95">
              <Icon name="users" className="h-4 w-4" strokeWidth={2} />Team
            </button>
          </div>
        </div>

        <div className="relative -mt-6 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          <button
            onClick={() => (tab === 'drivers' ? navigate('/drivers/new') : navigate('/coming-soon?title=Add%20new%20vehicle&text=Add%20a%20new%20vehicle%20to%20your%20fleet.&icon=truck'))}
            className="mb-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[15px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,.55)] transition active:scale-[.98]"
          >
            <Icon name={tab === 'drivers' ? 'userPlus' : 'plus'} className="h-5 w-5" strokeWidth={2.2} />
            {tab === 'drivers' ? 'Add new driver' : 'Add new vehicle'}
          </button>
          <div className="flex items-center gap-2.5">
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-2xl bg-slate-100 px-4 focus-within:ring-2 focus-within:ring-brand-orange">
            <Icon name="search" className="h-[18px] w-[18px] shrink-0 text-slate-400" strokeWidth={2} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === 'drivers' ? 'Search driver or vehicle' : 'Search vehicle number'} className="min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:font-normal placeholder:text-slate-400" />
            {q && <button onClick={() => setQ('')} aria-label="Clear" className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-slate-500"><Icon name="x" className="h-3.5 w-3.5" strokeWidth={2.4} /></button>}
          </label>
            {tab === 'drivers' && (
              <button onClick={() => setFilterOpen(true)} aria-label="Filter drivers" className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 transition active:scale-95 active:bg-slate-200">
                <Icon name="filter" className="h-5 w-5" strokeWidth={2} />
                {duty !== 'all' && <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-brand-orange ring-2 ring-slate-100" />}
              </button>
            )}
          </div>

          {tab === 'drivers' ? (
            <>
              <div className="mt-4 space-y-3">
                {shownDrivers.length === 0 && <p className={`${CARD} px-6 py-10 text-center text-[15px] font-bold text-slate-500`}>No drivers found</p>}
                {shownDrivers.map((d) => {
                  const st = FLEET[d.fs]
                  return (
                    <div key={d.driverId} role="button" tabIndex={0} onClick={() => navigate(`/drivers/${d.driverId}`)} className={`${CARD} cursor-pointer overflow-hidden transition active:scale-[0.99]`}>
                      <div className="flex items-center gap-3.5 p-4">
                        <Avatar name={d.name} size={`h-14 w-14 ring-[3px] ring-offset-2 ${st.ring}`} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[17px] font-extrabold leading-tight tracking-tight">{d.name}</p>
                          <span className="mt-1.5 inline-block rounded-md border border-slate-800/25 bg-[#FFE45C] px-2 py-0.5 text-[12px] font-extrabold tracking-[0.08em] text-slate-900">{d.vehicle}</span>
                        </div>
                        {d.fs === 'off' ? <span className="shrink-0 text-[24px] leading-none" role="img" aria-label="Off duty">😴</span> : <span className={`shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-bold ${st.pill}`}>{st.label}</span>}
                        <a href={`tel:${d.mobile}`} onClick={(e) => e.stopPropagation()} aria-label={`Call ${d.name}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50 text-brand-orange transition active:scale-90 active:bg-brand-orange active:text-white"><Icon name="phone" className="h-5 w-5" strokeWidth={2} /></a>
                      </div>

                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <div className="mt-4 space-y-3">
              {shownVehicles.length === 0 && <p className={`${CARD} px-6 py-10 text-center text-[15px] font-bold text-slate-500`}>No vehicles found</p>}
              {shownVehicles.map((v) => {
                const busy = !!v.driver?.prs
                return (
                  <div key={v.plate} role="button" tabIndex={0} onClick={() => navigate(`/vehicles/${encodeURIComponent(v.plate)}`)} className={`${CARD} flex cursor-pointer items-center gap-3.5 p-4 transition active:scale-[0.99]`}>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="truck" className="h-6 w-6" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16.5px] font-bold leading-tight">{v.plate}</span>
                      <span className="block truncate text-[12.5px] text-slate-500">{v.type}</span>
                      {v.driver ? (
                        <span className="mt-1 flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-700"><Avatar name={v.driver.name} size="w-5 h-5" /><span className="truncate">{v.driver.name}</span></span>
                      ) : (
                        <span className="mt-1 block text-[12.5px] font-semibold text-rose-500">No driver</span>
                      )}
                    </span>
                    {v.driver ? (
                      <span className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold ${busy ? 'bg-orange-50 text-brand-orange-dark' : 'bg-amber-50 text-amber-700'}`}>{busy ? 'On a trip' : 'Idle'}</span>
                    ) : (
                      <button onClick={(e) => { e.stopPropagation(); navigate('/drivers/new') }} className="shrink-0 rounded-full bg-brand-orange px-4 py-2 text-[13px] font-semibold text-white active:scale-95">Add driver</button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
      {filterOpen && (
        <div className="absolute inset-0 z-40 flex flex-col justify-end bg-slate-900/40">
          <div className="flex-1" onClick={() => setFilterOpen(false)} />
          <div className="rounded-t-[28px] bg-white px-5 pb-8 pt-3 shadow-[0_-12px_40px_rgba(15,27,61,0.25)]">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
            <h3 className="mb-3 text-[19px] font-extrabold tracking-tight">Filter drivers</h3>
            <div className="space-y-2">
              {[['all', 'All drivers', drivers.length], ['on', 'On duty', onCount], ['off', 'Off duty', drivers.length - onCount]].map(([k, label, n]) => (
                <button key={k} onClick={() => { setDuty(k); setFilterOpen(false) }} className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition active:scale-[0.99] ${duty === k ? 'border-brand-orange bg-orange-50' : 'border-slate-200'}`}>
                  <span className="flex-1 text-[15.5px] font-bold">{label}</span>
                  <span className="text-[14px] font-bold text-slate-500">{n}</span>
                  {duty === k && <Icon name="checkCircle" className="h-5 w-5 text-brand-orange" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <PrimaryNav />
    </div>
  )
}
