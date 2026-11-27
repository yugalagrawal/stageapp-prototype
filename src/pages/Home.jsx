import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPickups, getActivePrs, getCarrying, getOpenDrop, arriveAtHub, dropTotals, isPickupDone, isClosedOut, DROP_STAGE, PICKUP_STATUS } from '../data/prs'
import { ctaLabel, estDockets, loadText, nextRouteFor, pickupBefore, plainStatus, workOf } from './pickupHelpers'
import { MapArt } from './primary/FleetMap'
import { getPartner } from '../data/session'
import { useDrawer } from '../context/DrawerContext'
import BottomNav from '../components/BottomNav'
import HeaderActions from '../components/HelpCentre'
import Icon from '../components/Icon'

// Driver home — plain words, big tiles, one obvious next action.
// No "PRS / docket / run sheet" jargon here: "Pickup List" and "My Pickups".

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

const CARD = 'rounded-3xl border border-[#EBE7E2] bg-white shadow-soft'


function Ring({ pct }) {
  const r = 28
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-[72px] w-[72px] shrink-0">
      <svg viewBox="0 0 72 72" className="h-[72px] w-[72px] -rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" strokeWidth="8" className="stroke-orange-100" />
        <circle cx="36" cy="36" r={r} fill="none" strokeWidth="8" strokeLinecap="round" className="stroke-[#F97316] transition-all" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[17px] font-extrabold tracking-tight">{pct}<span className="text-[10px] font-semibold text-slate-400">%</span></span>
    </div>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const drawer = useDrawer()
  const partner = getPartner()
  const prs = location.search.includes('noprs') ? undefined : getActivePrs() // ?noprs previews the empty state
  const pickups = getPickups()
  const [tab, setTab] = useState('todo')
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])
  const date = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
  const time = now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()

  const hero = (issueTo, children) => (
    <div className="relative overflow-hidden bg-[#FBFAF8] px-5 pb-14 pt-2">
      <div className="relative flex items-center justify-between">
        <button onClick={() => drawer?.open()} className="flex min-w-0 items-center gap-3 text-left" aria-label="Open menu">
          <span className="relative">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F97316] text-[20px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(249,115,22,.7)]">{partner?.name?.[0]}</span>
            <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white" />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] text-slate-500">{greeting()}</span>
            <span className="block truncate text-[20px] font-extrabold leading-tight tracking-tight">{partner?.name?.split(' ')[0] || 'Driver'}</span>
          </span>
        </button>
        <HeaderActions issueTo={issueTo} />
      </div>
      <div className="relative mt-3 flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-[13px] font-medium text-slate-500">{partner?.org}</p>
        <p className="shrink-0 text-[14px] font-bold text-[#0F172A]">{date}<span className="font-medium text-slate-400"> · </span>{time}</p>
      </div>
      {children}
    </div>
  )

  const shell = (inner) => (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-[#FBFAF8] pb-[22px] pt-[54px] text-[#0F172A]">
      <div className="no-scrollbar flex-1 overflow-y-auto">{inner}</div>
      <BottomNav fresh />
    </div>
  )

  if (!prs) {
    return shell(
      <>
        {hero(null)}
        <div className="relative -mt-9 rounded-t-[32px] bg-[#FBFAF8] px-5 pb-8 pt-8">
          <div className={`${CARD} relative flex flex-col items-center overflow-hidden px-6 pb-8 pt-10 text-center`}>
            <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-[#FEEFE3] text-[#F97316] ring-8 ring-orange-50/60"><Icon name="trip" className="h-11 w-11" strokeWidth={1.6} /></span>
            <p className="relative mt-6 text-[22px] font-extrabold tracking-tight">No trips assigned yet</p>
            <p className="relative mt-2 max-w-[260px] text-[15px] leading-snug text-slate-500">New trips will appear here as soon as {partner?.org || 'your partner'} assigns one.</p>
            <span className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-[13.5px] font-bold text-emerald-700 ring-1 ring-emerald-200"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>On duty · Waiting for a trip</span>
          </div>
        </div>
      </>,
    )
  }

  const total = pickups.length
  const doneCount = pickups.filter(isPickupDone).length
  const problems = pickups.filter((p) => p.exception).length
  const pct = total ? Math.round((doneCount / total) * 100) : 0

  // While a drop trip is open the hub is the one thing to do: the next pickup waits in the list.
  const openDrop = getOpenDrop()
  const tripOn = !!openDrop && openDrop.stage === DROP_STAGE.ON_WAY
  const carrying = getCarrying()
  const current = tripOn ? undefined : pickups.find((p) => !isPickupDone(p) && !isClosedOut(p))
  const rest = pickups.filter((p) => p.id !== current?.id)
  const todo = rest.filter((p) => !isPickupDone(p) && !isClosedOut(p))
  const done = rest.filter((p) => isPickupDone(p) || isClosedOut(p))
  const shown = tab === 'todo' ? todo : done
  const carryParcels = carrying.reduce((n, p) => n + (p.packs?.length || p.packagesCount || 0), 0)
  const carryKg = Math.round(carrying.reduce((n, p) => n + (p.actualWeightKg || 0), 0))
  const work = workOf(prs)
  // PRS → drop mini hub, DRS → source mini hub, long haul → manifest start hub.
  const hubName = (work.tag === 'DRS' ? prs?.sourceHubName : work.tag === 'Long Haul' ? prs?.startHubName : prs?.hubName) || prs?.hubName || '—'
  // Estimated weight still to pick up (a) out of the whole run (b).
  const weightTotal = pickups.reduce((n, p) => n + (p.estWeightKg || 0), 0)
  const weightLeft = weightTotal - pickups.filter(isPickupDone).reduce((n, p) => n + (p.estWeightKg || 0), 0)

  return shell(
    <>
      {hero(current ? `/pickup/${current.id}/exception` : null)}
      <div className="relative -mt-9 rounded-t-[32px] bg-[#FBFAF8] px-5 pb-8">
        {/* Today's progress — same card as the partner Home */}
        <div className={`${CARD} relative -mt-10 overflow-hidden shadow-[0_16px_34px_-14px_rgba(249,115,22,.35)]`}>
          <span className="absolute right-3.5 top-3.5 rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-slate-500">{work.tag}</span>
          <div className="flex items-center gap-4 p-4">
            <Ring pct={pct} />
            <div className="min-w-0">
              <p className="text-[17px] font-bold leading-tight tracking-tight">{work.noun} done today</p>
              <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight">{doneCount}<span className="text-[16px] font-semibold text-slate-400"> of {total}</span></p>
            </div>
          </div>
          <div className="flex divide-x divide-slate-100 border-t border-slate-100">
            <div className="flex-1 py-3 text-center"><p className="text-[22px] font-extrabold leading-none tracking-tight">{weightLeft}<span className="text-[15px] font-semibold text-slate-400">/{weightTotal} kg</span></p><p className="mt-1 text-[12px] font-medium text-slate-500">Weight left</p></div>
            <div className={`relative flex-1 py-3 text-center ${problems ? 'bg-slate-50' : ''}`}>
              {problems > 0 && <span className="absolute right-3 top-3 flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" /></span>}
              <p className={`text-[22px] font-extrabold leading-none tracking-tight ${problems ? 'text-rose-600' : ''}`}>{problems}</p>
              <p className={`mt-1 text-[12px] ${problems ? 'font-bold text-rose-600' : 'font-medium text-slate-500'}`}>Exceptions</p>
            </div>
            <a href={`https://maps.google.com/?q=${encodeURIComponent(hubName)}`} target="_blank" rel="noreferrer" className="min-w-0 flex-1 px-2 py-3 text-center transition active:bg-orange-50">
              <p className="flex items-start justify-center gap-1"><Icon name="pin" className="h-4 w-4 shrink-0 text-[#F97316]" strokeWidth={2.2} /><span className="line-clamp-2 text-left text-[13px] font-extrabold leading-tight tracking-tight">{hubName}</span></p>
              <p className="mt-1 text-[12px] font-medium text-slate-500">Reporting Hub</p>
            </a>
          </div>
        </div>

        {/* Next pickup */}
        {current && (
          <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[20px] font-extrabold tracking-tight">{work.next}</h2>
            <button onClick={() => navigate('/route')} className="flex items-center gap-0.5 rounded-full px-1 py-1 text-[14px] font-bold text-[#C2410C] active:opacity-60">{work.seq}<Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.4} /></button>
          </div>
          <div className="overflow-hidden rounded-[28px] border border-[#EBE7E2] bg-white shadow-[0_18px_38px_-18px_rgba(249,115,22,.4)]">
            {/* where: map strip with the stop */}
            <div className="relative h-[110px] overflow-hidden">
              <MapArt />
              <span className="absolute left-1/2 top-[46%] -ml-[22px] -mt-[22px]">
                <span className="absolute inset-0 animate-ping rounded-full bg-[#F97316] opacity-30" />
                <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[#F97316] text-white shadow-[0_8px_18px_-6px_rgba(249,115,22,.8)] ring-4 ring-white"><Icon name="pin" className="h-5 w-5" strokeWidth={2.2} /></span>
              </span>
            </div>

            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-[19px] font-extrabold leading-tight tracking-tight">{current.client}</p>
                  <p className="mt-0.5 text-[14px] font-semibold text-[#C2410C]">{current.consignor.name}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                <a href={`https://maps.google.com/?q=${encodeURIComponent(current.address + ', ' + current.city)}`} target="_blank" rel="noreferrer" aria-label="Navigate" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F172A]/10 text-[#0F172A] transition active:scale-95 active:bg-orange-100"><Icon name="pin" className="h-5 w-5" strokeWidth={2.2} /></a>
                <a href={`tel:${current.consignor.phone}`} aria-label={`Call ${current.consignor.name}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F172A]/10 text-[#0F172A] transition active:scale-95 active:bg-orange-100"><Icon name="phone" className="h-5 w-5" strokeWidth={2.2} /></a>
                </div>
              </div>
              <p className="mt-1.5 text-[14px] leading-snug text-slate-500">{current.address}</p>

              {/* before time · est. weight · est. dockets — one line */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  ['clock', pickupBefore(current.slot)],
                  ['box', current.estWeightKg ? `~${current.estWeightKg} kg` : '—'],
                  ['list', `~${estDockets(current)} ${estDockets(current) === 1 ? 'docket' : 'dockets'}`],
                ].map(([icon, value]) => (
                  <div key={icon} className="flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-50 px-2 ring-1 ring-slate-200">
                    <Icon name={icon} className="h-4 w-4 shrink-0 text-[#0F172A]/60" strokeWidth={2} />
                    <span className="text-[13.5px] font-extrabold tracking-tight">{value}</span>
                  </div>
                ))}
              </div>

              <button onClick={() => navigate(nextRouteFor(current))} className="mt-3.5 flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-[#F97316] text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,0.6)] transition active:scale-[.98] active:bg-[#EA580C]">
                {ctaLabel(current)}<Icon name="chevronRight" className="h-6 w-6" />
              </button>
              {(current.status === PICKUP_STATUS.PENDING || current.status === PICKUP_STATUS.DETAILS_PENDING) && (
                <button onClick={() => navigate(`/pickup/${current.id}/exception${current.status === PICKUP_STATUS.PENDING ? '?early' : ''}`)} className="mt-1 flex h-9 w-full items-center justify-center gap-1.5 text-[12.5px] font-bold text-rose-600 active:opacity-60"><Icon name="alert" className="h-3.5 w-3.5" strokeWidth={2.2} />Can't pick up? Mark exception</button>
              )}
            </div>
          </div>
          </div>
        )}

        {/* Drop trip in progress: the hub is the next thing to do */}
        {openDrop && (() => {
          const t = dropTotals(openDrop)
          const arrived = openDrop.stage === DROP_STAGE.ARRIVED
          return (
            <div className="mt-6">
              <div className={`${CARD} p-5`}>
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]"><Icon name="warehouse" className="h-6 w-6" /></span>
                  <div className="min-w-0">
                    <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">{arrived ? 'At the hub' : 'Drop trip'}</p>
                    <p className="truncate text-[19px] font-extrabold leading-tight tracking-tight">{arrived ? 'Waiting for unloading' : `Going to ${hubName}`}</p>
                  </div>
                </div>
                <p className="mt-2 text-[14px] text-slate-500">{openDrop.pickupIds.length} {openDrop.pickupIds.length === 1 ? 'pickup' : 'pickups'} · {t.parcels} parcels{arrived ? '. Unload request sent to the LT team.' : '. Tap when you reach the hub.'}</p>
                <button onClick={() => { if (!arrived) arriveAtHub(openDrop.id); navigate('/mini-hub-scan') }} className="mt-4 flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-[#F97316] text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,0.6)] active:bg-[#EA580C]">{arrived ? 'View status' : 'Arrived at Mini hub'}<Icon name="chevronRight" className="h-6 w-6" /></button>
              </div>
            </div>
          )
        })()}

        {/* Parcels in the vehicle: can be dropped any time, even with pickups left */}
        {!tripOn && carrying.length > 0 && (
          <div className="mt-6">
            <div className={`${CARD} p-5`}>
              {!current ? (
                <div className="text-center">
                  <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600"><Icon name="checkCircle" className="h-9 w-9" /></span>
                  <p className="mt-4 text-[22px] font-extrabold tracking-tight">All pickups done!</p>
                  <p className="mt-1 text-[16px] text-slate-500">Now drop the parcels at the hub.</p>
                </div>
              ) : null}
              <div className={`flex items-center gap-3.5 ${!current ? 'mt-5 border-t border-slate-100 pt-4' : ''}`}>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[#F97316]"><Icon name="truck" className="h-6 w-6" /></span>
                <div className="min-w-0">
                  <p className="text-[17px] font-extrabold leading-tight tracking-tight">In your vehicle</p>
                  <p className="text-[13.5px] font-medium text-slate-500">{carrying.length} {carrying.length === 1 ? 'pickup' : 'pickups'} · {carryParcels} parcels{carryKg ? ` · ${carryKg} kg` : ''}</p>
                </div>
              </div>
              {current && <p className="mt-2 text-[13.5px] leading-snug text-slate-500">Going near the hub? You can drop these now and carry on with the rest.</p>}
              <button onClick={() => navigate('/mini-hub-scan')} className={current ? 'mt-4 flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-white text-[15.5px] font-bold text-slate-800 ring-1 ring-slate-300 transition active:scale-[.98] active:bg-slate-50' : 'mt-4 flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-[#F97316] text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,0.6)] active:bg-[#EA580C]'}>Drop at Hub<Icon name="chevronRight" className={current ? 'h-4 w-4' : 'h-6 w-6'} strokeWidth={2.4} /></button>
            </div>
          </div>
        )}

        {/* Run finished: everything picked or closed out, and everything handed over */}
        {!openDrop && !current && carrying.length === 0 && (
          <div className="mt-7">
            <div className={`${CARD} p-6 text-center`}>
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600"><Icon name="checkCircle" className="h-9 w-9" /></span>
              <p className="mt-4 text-[22px] font-extrabold tracking-tight">{pickups.some((p) => p.status === PICKUP_STATUS.REACHED_MINI_HUB) ? 'Run complete' : 'No pickups left'}</p>
              <p className="mt-1 text-[16px] text-slate-500">{pickups.some((p) => p.status === PICKUP_STATUS.REACHED_MINI_HUB) ? 'All parcels are handed over at the hub.' : 'Nothing to pick up or drop.'}</p>
            </div>
          </div>
        )}

        {/* Pickup list */}
        <div className="mt-8">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="text-[22px] font-extrabold tracking-tight">Pickup List</h2>
            <p className="text-[14.5px] font-medium text-slate-500">{todo.length} more to go</p>
          </div>

          <div className="flex rounded-2xl bg-slate-100 p-1 text-[15px] font-bold">
            {[['todo', `To Do ${todo.length}`], ['done', `Done ${done.length}`]].map(([k, label]) => (
              <button key={k} onClick={() => setTab(k)} className={`h-11 flex-1 rounded-xl transition ${tab === k ? 'bg-[#F97316] text-white shadow-soft' : 'text-slate-500'}`}>{label}</button>
            ))}
          </div>

          {shown.length === 0 ? (
            <div className={`${CARD} mt-4 px-6 py-10 text-center text-[16px] font-medium text-slate-500`}>
              {tab === 'todo' ? 'No more pickups. Great work!' : 'No pickups done yet.'}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {shown.map((p) => {
                const st = plainStatus(p)
                const closed = isClosedOut(p)
                const isDone = isPickupDone(p) || closed
                return (
                  <div key={p.id} className={`${CARD} overflow-hidden`}>
                    <div className="flex items-center gap-2 px-3.5 pt-3.5">
                      <button onClick={() => navigate(`/pickup/${p.id}`)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] font-extrabold ${closed ? 'bg-rose-50 text-rose-600' : isDone ? 'bg-emerald-50 text-emerald-600' : 'bg-[#FEEFE3] text-[#F97316]'}`}>
                          {isDone ? <Icon name={closed ? 'x' : 'check'} className="h-[18px] w-[18px]" strokeWidth={2.6} /> : p.sequence}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{p.client}</span>
                          <span className="block truncate text-[13px] font-semibold text-[#C2410C]">{p.consignor.name}</span>
                        </span>
                      </button>
                      <a href={`https://maps.google.com/?q=${encodeURIComponent(p.address + ', ' + p.city)}`} target="_blank" rel="noreferrer" aria-label="Location" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0F172A]/10 text-[#0F172A] transition active:scale-95 active:bg-orange-100"><Icon name="pin" className="h-5 w-5" strokeWidth={2.2} /></a>
                      <a href={`tel:${p.consignor.phone}`} aria-label={`Call ${p.consignor.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0F172A]/10 text-[#0F172A] transition active:scale-95 active:bg-orange-100"><Icon name="phone" className="h-5 w-5" strokeWidth={2.2} /></a>
                    </div>
                    <button onClick={() => navigate(`/pickup/${p.id}`)} className="mt-2 block w-full px-3.5 pb-2 text-left text-[13px] leading-snug text-slate-500"><span className="line-clamp-1">{p.address}</span></button>
                    <div className="px-3.5 pb-3.5">
                      {isDone ? (
                        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-bold ${st.pill}`}><span className={`h-2 w-2 rounded-full ${st.dot}`} />{st.label}<span className="font-semibold text-slate-500">· {loadText(p)}</span></span>
                      ) : (
                        <>
                          <div className="flex items-center gap-3 text-[12.5px] font-bold text-[#0F172A]">
                            {[['clock', pickupBefore(p.slot)], ['box', p.estWeightKg ? `~${p.estWeightKg} kg` : '—'], ['list', `~${estDockets(p)} ${estDockets(p) === 1 ? 'docket' : 'dockets'}`]].map(([icon, value]) => (
                              <span key={icon} className="flex items-center gap-1 whitespace-nowrap"><Icon name={icon} className="h-3.5 w-3.5 text-[#0F172A]/60" strokeWidth={2} />{value}</span>
                            ))}
                          </div>
                          <button onClick={() => navigate(nextRouteFor(p))} className="mt-2.5 flex h-11 w-full items-center justify-center gap-1 rounded-xl bg-[#F97316] text-[15.5px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(249,115,22,0.6)] transition active:scale-[.98] active:bg-[#EA580C]">
                            {ctaLabel(p)}<Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.6} />
                          </button>
                          {(p.status === PICKUP_STATUS.PENDING || p.status === PICKUP_STATUS.DETAILS_PENDING) && (
                            <button onClick={() => navigate(`/pickup/${p.id}/exception${p.status === PICKUP_STATUS.PENDING ? '?early' : ''}`)} className="flex h-8 w-full items-center justify-center gap-1.5 text-[12px] font-bold text-rose-600 active:opacity-60"><Icon name="alert" className="h-3.5 w-3.5" strokeWidth={2.2} />Can't pick up? Mark exception</button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>,
  )
}
