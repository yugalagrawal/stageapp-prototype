import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPartner } from '../../data/session'
import { useDrawer } from '../../context/DrawerContext'
import PrimaryNav from '../../components/PrimaryNav'
import HeaderActions from '../../components/HelpCentre'
import Icon from '../../components/Icon'
import { Avatar } from '../../components/ui'
import { getPartnerOverview, greeting } from './shared'
import { getDeliveryOverview } from './deliveryMock'
import { getPartnerVehicles } from './vehiclesMock'
import { pickupBreaches, deliveryBreaches, lateText } from './sla'
import { isPickupDone } from '../../data/prs'
import ModeSwitch from './ModeSwitch'
import { useViewMode } from './viewMode'
import { FLEET, fleetState } from './fleetStatus'
import { FleetMapPreview } from './FleetMap'

// Primary (partner owner) home — same language as onboarding & login: peach hero, white sheet,
// orange as the single accent, navy ink, soft pills for status.

// Run sheet needing action: no driver, or its driver is off duty.
function offDutyRunsOf(o) {
  return o.prsList.filter((r) => r.state !== 'completed' && r.driverId && o.drivers.some((d) => d.driverId === r.driverId && !d.onDuty))
}
const breachesOf = (o, kind) => (kind === 'deliveries' ? deliveryBreaches(o.prsList, o.drivers) : pickupBreaches(o.prsList, o.drivers, isPickupDone))
const urgentCount = (o, kind) => o.unassigned.length + offDutyRunsOf(o).length + (breachesOf(o, kind).length ? 1 : 0)

const FLEET_ROWS = 4 // drivers shown on Home before "See all"

const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'

function Ring({ pct }) {
  const r = 28
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-[72px] w-[72px] shrink-0">
      <svg viewBox="0 0 72 72" className="h-[72px] w-[72px] -rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" strokeWidth="8" className="stroke-orange-100" />
        <circle cx="36" cy="36" r={r} fill="none" strokeWidth="8" strokeLinecap="round" className="stroke-brand-orange transition-all" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[17px] font-extrabold tracking-tight">{pct}<span className="text-[10px] font-semibold text-slate-400">%</span></span>
    </div>
  )
}

function Section({ title, id, right, action, onAction, children }) {
  return (
    <section id={id} className="mt-7">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[20px] font-extrabold tracking-tight">{title}</h2>
        {right}
        {action && <button onClick={onAction} className="flex items-center text-[14px] font-semibold text-brand-orange active:opacity-60">{action}<Icon name="chevronRight" className="h-4 w-4" /></button>}
      </div>
      {children}
    </section>
  )
}

// Urgent item: same card as everything else, with a red outline.
function UrgentCard({ title, sub, cta, onClick }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl border-2 border-rose-400 bg-white p-3.5 shadow-soft">
      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-50 text-rose-500"><span className="absolute inset-0 animate-ping rounded-2xl bg-rose-300 opacity-40" /><Icon name="alert" className="relative h-5 w-5" strokeWidth={2.1} /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold leading-tight">{title}</p>
        <p className="mt-0.5 truncate text-[12.5px] text-slate-500">{sub}</p>
      </div>
      <button onClick={onClick} className="shrink-0 rounded-full bg-brand-orange px-4 py-2 text-[13px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(217,79,28,.6)] transition active:scale-95">{cta}</button>
    </div>
  )
}

function Stat({ value, label, urgent = false, onClick }) {
  return (
    <button onClick={onClick} className={`relative flex-1 py-3 text-center transition active:bg-slate-50 ${urgent ? 'bg-slate-50' : ''}`}>
      {urgent && <span className="absolute right-3 top-3 flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" /></span>}
      <p className={`text-[22px] font-extrabold leading-none tracking-tight ${urgent ? 'text-rose-600' : 'text-brand-navy'}`}>{value}</p>
      <p className={`mt-1 text-[12px] ${urgent ? 'font-bold text-rose-600' : 'font-medium text-slate-500'}`}>{label}</p>
    </button>
  )
}

export default function PrimaryHome() {
  const navigate = useNavigate()
  const drawer = useDrawer()
  const me = getPartner()
  const [mode, setMode] = useViewMode()
  const pickups = getPartnerOverview(me.partnerId)
  const deliveries = getDeliveryOverview(me.partnerId)
  const o = mode === 'deliveries' ? deliveries : pickups // long haul has no data yet
  const comingSoon = mode === 'longhaul'
  const goRun = (id) => (mode !== 'deliveries' && id ? navigate(`/prs/${id}`) : navigate('/prs')) // delivery run sheets: screen not built yet
  const noun = mode === 'deliveries' ? 'Deliveries' : 'Pickups'
  const fleet = o.drivers.map((d) => ({ ...d, fs: fleetState(d) })).sort((a, b) => FLEET[a.fs].rank - FLEET[b.fs].rank)
  const [dutyTab, setDutyTab] = useState('on')
  const [useSheet, setUseSheet] = useState(null) // { vehicle, driverId, runId }
  const [toast, setToast] = useState('')
  const onDutyCount = fleet.filter((d) => d.onDuty).length
  const inTab = fleet.filter((d) => (dutyTab === 'on' ? d.onDuty : !d.onDuty))
  const shownDrivers = inTab.slice(0, FLEET_ROWS)
  const offDutyRuns = offDutyRunsOf(o)
  const breaches = breachesOf(o, mode === 'deliveries' ? 'deliveries' : 'pickups')
  const attention = urgentCount(o, mode === 'deliveries' ? 'deliveries' : 'pickups')
  const allVehicles = getPartnerVehicles(me.partnerId, fleet)
  // Idle vehicles: no driver, or the driver has no run sheet yet. No-driver ones first.
  const idleVehicles = getPartnerVehicles(me.partnerId, o.drivers).filter((v) => !v.driver || !v.driver.prs).sort((a, b) => Number(!!a.driver) - Number(!!b.driver))
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])
  const date = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
  const time = now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()
  const monthName = new Date().toLocaleDateString('en-IN', { month: 'long' })
  const prevMonth = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1).toLocaleDateString('en-IN', { month: 'long' })

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        {/* Hero */}
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-14 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center justify-between">
            <button onClick={() => drawer?.open()} className="flex min-w-0 items-center gap-3 text-left" aria-label="Open menu">
              <span className="relative">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-orange-light to-brand-orange text-[20px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(217,79,28,.7)]">{me.name[0]}</span>
                <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] text-slate-500">{greeting()}</span>
                <span className="block truncate text-[20px] font-extrabold leading-tight tracking-tight">{me.name.split(' ')[0]}</span>
              </span>
            </button>
            <HeaderActions />
          </div>
          <div className="relative mt-3 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-[13px] font-medium text-slate-500">{me.org}</p>
            <p className="shrink-0 text-[14px] font-bold text-brand-navy">{date}<span className="font-medium text-slate-400"> · </span>{time}</p>
          </div>
          <div className="relative mt-4"><ModeSwitch mode={mode} onChange={setMode} counts={{ pickups: urgentCount(pickups, 'pickups'), deliveries: urgentCount(deliveries, 'deliveries') }} /></div>
        </div>

        <div className="relative -mt-9 rounded-t-[32px] bg-white px-5 pb-8">
          {comingSoon ? (
            <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-14 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-orange-50 text-brand-orange"><Icon name="truck" className="h-8 w-8" strokeWidth={1.8} /></span>
              <h2 className="mt-5 text-[22px] font-extrabold tracking-tight">Long Haul is coming soon</h2>
              <p className="mt-2 max-w-[260px] text-[14px] leading-relaxed text-slate-500">Long-distance trips will be managed here, just like pickups and deliveries.</p>
            </div>
          ) : (
          <>
          {/* Today */}
          <div className={`${CARD} -mt-10 overflow-hidden shadow-[0_16px_34px_-14px_rgba(168,55,16,.35)]`}>
            <div className="relative flex items-center gap-4 p-4">
              <Ring pct={o.pct} />
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-bold leading-tight tracking-tight">{noun} done today</p>
                <p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight">{o.donePickups}<span className="text-[17px] font-semibold text-slate-400"> of {o.totalPickups}</span></p>
              </div>
            </div>
            <div className="flex divide-x divide-slate-100 border-t border-slate-100">
              <Stat value={o.prsList.length} label="Trips" onClick={() => navigate('/prs')} />
              <Stat value={attention} label="Need action" urgent={attention > 0} onClick={() => document.getElementById('attention')?.scrollIntoView({ behavior: 'smooth', block: 'center' })} />
              <Stat value={o.onRun} label="Vehicles on run" onClick={() => navigate('/drivers')} />
            </div>
          </div>

          {/* Needs attention */}
          {(attention > 0 || o.exceptionList.length > 0) && (
            <Section title={<span className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-rose-500"><Icon name="alert" className="h-4 w-4" strokeWidth={2.2} /></span>Needs immediate action</span>} id="attention">
              <div className="space-y-3">
                {breaches.length > 0 && (
                  <UrgentCard title={`${breaches.length} ${noun.toLowerCase().replace(/s$/, '')}${breaches.length > 1 ? 's' : ''} breached SLA`} sub={`Longest delay · ${lateText(breaches[0].lateMin).replace(' late', '')}`} cta="View" onClick={() => navigate(`/sla?mode=${mode === 'deliveries' ? 'deliveries' : 'pickups'}`)} />
                )}
                {o.unassigned.map((r) => (
                  <UrgentCard key={r.id} title={`${r.id} has no driver`} sub={`${r.total} ${noun.toLowerCase().replace(/s$/, '')}${r.total > 1 ? 's' : ''} waiting`} cta="Assign" onClick={() => goRun(r.id)} />
                ))}
                {offDutyRuns.map((r) => {
                  const d = o.drivers.find((x) => x.driverId === r.driverId)
                  const left = r.total - r.done
                  return <UrgentCard key={r.id} title={`${d?.name} is off duty`} sub={`${r.id} · ${left} ${noun.toLowerCase().replace(/s$/, '')}${left > 1 ? 's' : ''} left`} cta="Change" onClick={() => goRun(r.id)} />
                })}
                {o.exceptionList.map(({ pickup, prs }) => {
                  const d = o.drivers.find((x) => x.driverId === prs.driverId)
                  return (
                    <button key={pickup.id} onClick={() => goRun(prs.id)} className={`${CARD} flex w-full items-center gap-3.5 p-4 text-left transition active:scale-[0.99]`}>
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600"><Icon name="alert" className="h-5 w-5" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[16px] font-bold leading-tight">{pickup.client}</p>
                        <p className="mt-0.5 truncate text-[13px] text-slate-500">{pickup.exception.note || 'Problem reported'} · {d?.name || prs.id}</p>
                      </div>
                      <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" />
                    </button>
                  )
                })}
              </div>
            </Section>
          )}

          {/* Payments */}
          <div className={`${CARD} mt-7 overflow-hidden`}>
            <div className="bg-gradient-to-br from-orange-50 via-white to-white p-4 pb-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-brand-orange shadow-soft"><Icon name="rupee" className="h-4 w-4" strokeWidth={2.2} /></span>
                <p className="text-[13px] font-semibold text-slate-500">Earned so far · {monthName}</p>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-3">
                <p className="text-[32px] font-extrabold leading-none tracking-tight">₹1,86,400</p>
                <button onClick={() => navigate('/coming-soon?title=Raise%20Advance&text=Get%20part%20of%20your%20earnings%20before%20the%20payout%20date.&icon=rupee')} className="shrink-0 rounded-full bg-brand-orange px-4 py-2.5 text-[13.5px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(217,79,28,.7)] transition active:scale-95">Raise Advance</button>
              </div>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 text-[12px] text-slate-500">
                <span>Estimated <b className="font-bold text-brand-navy">₹2,14,000</b> by month end</span>
                <span>·</span>
                <span className="flex items-center gap-0.5 font-bold text-emerald-600"><Icon name="chevronRight" className="h-3 w-3 -rotate-90" strokeWidth={3} />31% vs {prevMonth}</span>
              </p>
            </div>
            <div className="flex divide-x divide-slate-100 border-t border-slate-100">
              <div className="flex-[1.25] px-4 py-3"><p className="text-[11.5px] font-medium text-slate-500">Total trips</p><p className="text-[17px] font-extrabold leading-tight">128</p><p className="mt-0.5 text-[10.5px] font-medium leading-snug text-slate-400">PRS 74 + DRS 48 + Long Haul 6</p></div>
              <div className="flex-1 px-4 py-3"><p className="text-[11.5px] font-medium text-slate-500">{prevMonth} earnings</p><p className="text-[17px] font-extrabold leading-tight">₹1,63,500</p></div>
            </div>
          </div>

          {/* Fleet */}
          <Section
            title="Your drivers"
            right={
              <div className="flex rounded-full bg-slate-100 p-1 text-[12px] font-semibold">
                {[['on', `On duty ${onDutyCount}`], ['off', `Off duty ${fleet.length - onDutyCount}`]].map(([k, label]) => (
                  <button key={k} onClick={() => setDutyTab(k)} className={`rounded-full px-3 py-1.5 transition ${dutyTab === k ? (k === 'on' ? 'bg-emerald-500 text-white shadow-soft' : 'bg-slate-600 text-white shadow-soft') : 'text-slate-500'}`}>{label}</button>
                ))}
              </div>
            }
          >
            <div className={`${CARD} divide-y divide-slate-100 overflow-hidden`}>
              {shownDrivers.length === 0 && <p className="px-5 py-8 text-center text-[14px] font-medium text-slate-500">{dutyTab === 'on' ? 'No drivers on duty' : 'Everyone is on duty'}</p>}
              {shownDrivers.map((d) => {
                const st = FLEET[d.fs]
                return (
                  <div key={d.driverId} role="button" tabIndex={0} onClick={() => (d.prs ? goRun(d.prs.id) : navigate('/drivers'))} className="flex cursor-pointer items-center gap-3.5 p-4 active:bg-slate-50">
                    <Avatar name={d.name} size={`h-12 w-12 ring-[3px] ring-offset-2 ${st.ring}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-bold leading-tight">{d.name}</span>
                      <span className="mt-1 block truncate text-[13px] text-slate-500">{d.vehicle}</span>
                    </span>
                    {d.fs === 'off' ? <span className="shrink-0 text-[24px] leading-none" role="img" aria-label="Off duty">😴</span> : <span className={`shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-bold ${st.pill}`}>{st.label}</span>}
                    <a href={`tel:${d.mobile}`} onClick={(e) => e.stopPropagation()} aria-label={`Call ${d.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-brand-orange transition active:scale-90 active:bg-brand-orange active:text-white"><Icon name="phone" className="h-[18px] w-[18px]" strokeWidth={2} /></a>
                  </div>
                )
              })}
              {inTab.length > FLEET_ROWS && (
                <button onClick={() => navigate('/drivers')} className="flex w-full items-center justify-center gap-1 py-3.5 text-[14px] font-semibold text-brand-orange active:bg-slate-50">See all {inTab.length} drivers<Icon name="chevronRight" className="h-4 w-4" /></button>
              )}
            </div>

          </Section>

          {/* Track fleet */}
          <Section title="Track your fleet">
            <FleetMapPreview vehicles={allVehicles} onOpen={() => navigate('/fleet-map')} />
          </Section>

          {/* Idle vehicles */}
          <Section title="Your idle vehicles" right={<span className="rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-bold text-slate-600">{idleVehicles.length}</span>}>
            {idleVehicles.length === 0 ? (
              <div className={`${CARD} px-5 py-8 text-center text-[14px] font-medium text-slate-500`}>All vehicles are busy</div>
            ) : (
              <div className={`${CARD} divide-y divide-slate-100 overflow-hidden`}>
                {idleVehicles.map((v) => (
                  <div key={v.plate} className="flex items-center gap-3.5 p-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="truck" className="h-6 w-6" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16px] font-bold leading-tight">{v.plate}</span>
                      <span className="mt-0.5 block truncate text-[12.5px] text-slate-500">{v.type}</span>
                      {v.driver ? (
                        <span className="mt-1 flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-700"><Avatar name={v.driver.name} size="w-5 h-5" /><span className="truncate">{v.driver.name}</span></span>
                      ) : (
                        <span className="mt-1 block text-[12.5px] font-semibold text-rose-600">No driver yet</span>
                      )}
                      <span className="mt-0.5 block text-[12px] text-slate-400">{v.driver ? (v.driver.onDuty ? 'Driver is ready · no work assigned' : 'Driver is off duty') : 'Needs a driver and a run sheet'}</span>
                    </span>
                    <button onClick={() => setUseSheet({ vehicle: v, driverId: v.driver?.driverId ?? null, runId: null })} className="shrink-0 rounded-full bg-brand-orange px-4 py-2 text-[13px] font-semibold text-white active:scale-95">{v.driver ? 'Use vehicle' : 'Add driver'}</button>
                  </div>
                ))}
              </div>
            )}
          </Section>

          </>
          )}
        </div>
      </div>
      {toast && <div className="pointer-events-none absolute inset-x-6 bottom-[96px] z-50 rounded-2xl bg-brand-navy px-4 py-3 text-center text-[14px] font-semibold text-white shadow-xl">{toast}</div>}
      {useSheet && (() => {
        const v = useSheet.vehicle
        const freeDrivers = fleet.filter((d) => d.fs === 'free')
        const runs = [
          ...pickups.unassigned.map((r) => ({ ...r, kind: 'Pickup' })),
          ...deliveries.unassigned.map((r) => ({ ...r, kind: 'Delivery' })),
        ]
        const driver = v.driver || freeDrivers.find((d) => d.driverId === useSheet.driverId) || null
        const ready = driver && useSheet.runId
        const pickRun = (id) => setUseSheet({ ...useSheet, runId: id })
        const confirm = () => {
          const run = runs.find((r) => r.id === useSheet.runId)
          setToast(`${run.id} assigned to ${driver.name} · ${v.plate}`)
          setUseSheet(null)
          setTimeout(() => setToast(''), 2800)
        }
        return (
          <div className="absolute inset-0 z-40 flex flex-col justify-end bg-slate-900/40">
            <div className="flex-1" onClick={() => setUseSheet(null)} />
            <div className="max-h-[80%] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-8 pt-3 shadow-[0_-12px_40px_rgba(15,27,61,0.25)]">
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="truck" className="h-5 w-5" /></span>
                <div>
                  <h3 className="text-[18px] font-extrabold leading-tight tracking-tight">Use {v.plate}</h3>
                  <p className="text-[12.5px] text-slate-500">{v.type}</p>
                </div>
              </div>

              <p className="mb-2 mt-5 text-[12px] font-bold uppercase tracking-[0.12em] text-slate-400">1 · Driver</p>
              {v.driver ? (
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3">
                  <Avatar name={v.driver.name} size="w-10 h-10" />
                  <div className="min-w-0 flex-1"><p className="truncate text-[15px] font-bold leading-tight">{v.driver.name}</p><p className="text-[12.5px] text-slate-500">{v.driver.onDuty ? 'On duty · ready' : 'Off duty'}</p></div>
                  <Icon name="checkCircle" className="h-5 w-5 text-emerald-500" />
                </div>
              ) : (
                <div className="space-y-2">
                  {freeDrivers.map((d) => (
                    <button key={d.driverId} onClick={() => setUseSheet({ ...useSheet, driverId: d.driverId })} className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${useSheet.driverId === d.driverId ? 'border-brand-orange bg-orange-50' : 'border-slate-200'}`}>
                      <Avatar name={d.name} size="w-10 h-10" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-bold leading-tight">{d.name}</span><span className="text-[12.5px] text-slate-500">Available · {d.vehicle}</span></span>
                      {useSheet.driverId === d.driverId && <Icon name="checkCircle" className="h-5 w-5 text-brand-orange" />}
                    </button>
                  ))}
                  <button onClick={() => navigate('/drivers/new')} className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-slate-300 p-3 text-left text-[15px] font-semibold text-brand-orange active:bg-orange-50"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-50"><Icon name="userPlus" className="h-5 w-5" /></span>Add a new driver</button>
                </div>
              )}

              <p className="mb-2 mt-5 text-[12px] font-bold uppercase tracking-[0.12em] text-slate-400">2 · Run sheet</p>
              {runs.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 p-4 text-center text-[13px] text-slate-500">No unassigned run sheets right now</p>
              ) : (
                <div className="space-y-2">
                  {runs.map((r) => (
                    <button key={r.id} onClick={() => pickRun(r.id)} className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${useSheet.runId === r.id ? 'border-brand-orange bg-orange-50' : 'border-slate-200'}`}>
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-brand-orange"><Icon name="list" className="h-5 w-5" /></span>
                      <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold leading-tight">{r.id}</span><span className="text-[12.5px] text-slate-500">{r.kind} · {r.total} stop{r.total > 1 ? 's' : ''}</span></span>
                      {useSheet.runId === r.id && <Icon name="checkCircle" className="h-5 w-5 text-brand-orange" />}
                    </button>
                  ))}
                </div>
              )}

              <button disabled={!ready} onClick={confirm} className="mt-6 flex h-12 w-full items-center justify-center rounded-2xl bg-brand-orange text-[15px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,.55)] transition active:scale-[.98] disabled:opacity-40 disabled:shadow-none">Assign run sheet</button>
            </div>
          </div>
        )
      })()}
      <PrimaryNav />
    </div>
  )
}
