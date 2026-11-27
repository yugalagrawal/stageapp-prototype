import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getPickups, getActivePrs, getCarrying, getOpenDrop, dropPickups, dropTotals, hubPoc, startDrop, cancelDrop, arriveAtHub,
  isClosedOut, isPickupDone, DROP_STAGE,
} from '../data/prs'
import TopBar from '../components/TopBar'
import BottomNav from '../components/BottomNav'
import Icon from '../components/Icon'
import { fmtDocket } from '../data/docketKit'

const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
const CTA = 'flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,.6)] transition active:scale-[.98] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none'
const GHOST = 'flex h-12 w-full items-center justify-center rounded-2xl bg-white text-[15px] font-bold text-slate-800 ring-1 ring-slate-300 transition active:scale-[.98] active:bg-slate-50'
const kgOf = (p) => Math.round((p.dockets || []).filter(Boolean).reduce((n, d) => n + (d.actualWeightKg || 0), 0) || p.actualWeightKg || 0)
const parcelsOf = (p) => (p.packs?.length || p.packagesCount || 0)
const docketsOf = (p) => ((p.dockets || []).filter(Boolean).map((d) => fmtDocket(d.docketNumber)).join(', ') || fmtDocket(p.docketNumber) || '—')
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const timeOf = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

// Drop at Mini Hub. The driver can drop any time they are carrying parcels, even with pickups still to do:
// choose the pickups -> travel to the hub -> "Arrived at Mini hub" (driver's last step) -> waiting for the hub team to unload.
export default function MiniHubScan() {
  const navigate = useNavigate()
  const [, bump] = useState(0)
  const refresh = () => bump((n) => n + 1)
  useEffect(() => { const i = setInterval(refresh, 1000); return () => clearInterval(i) }, [])
  const prs = getActivePrs()
  const open = getOpenDrop()
  const [picked, setPicked] = useState(null) // pickup ids ticked for the next trip (null = all)

  const carrying = getCarrying()
  const toDo = getPickups().filter((p) => !isPickupDone(p) && !isClosedOut(p))
  const hub = prs?.hubName || '—'

  const head = (title, sub) => <TopBar title={title} subtitle={sub} back />
  const frame = (title, sub, body) => (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-[#FBFAF8] pb-[22px] pt-[54px] text-brand-navy">
      {head(title, sub)}
      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8 pt-1">{body}</div>
      <BottomNav fresh />
    </div>
  )
  const hubCard = (label) => (
    <div className={`${CARD} flex items-center gap-3.5 p-4`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="pin" className="h-5 w-5" strokeWidth={2.2} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="truncate text-[17px] font-extrabold leading-tight tracking-tight">{hub}</p>
      </div>
      <a href={`https://maps.google.com/?q=${encodeURIComponent(hub)}`} target="_blank" rel="noreferrer" aria-label="Navigate to hub" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900/10 text-slate-900 transition active:scale-95"><Icon name="navigate" className="h-5 w-5" strokeWidth={2.2} /></a>
    </div>
  )

  // ---- 3. Arrived: the driver's work is done, waiting for the hub team to unload ----
  if (open && open.stage === DROP_STAGE.ARRIVED) {
    const ps = dropPickups(open)
    const t = dropTotals(open)
    const poc = hubPoc(open.hubName)
    const secs = Math.max(0, Math.floor((Date.now() - open.arrivedAt) / 1000))
    const wait = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`
    const steps = [
      { label: 'Arrived at hub', at: timeOf(open.arrivedAt), state: 'done' },
      { label: 'Unload request sent to LT team', at: timeOf(open.arrivedAt), state: 'done' },
      { label: 'Unloading by hub team', at: 'In progress', state: 'now' },
      { label: 'Handed over', at: '', state: 'next' },
    ]
    return frame('At the hub', `${open.id} · ${open.hubName}`, (
      <>
        <div className={`${CARD} flex flex-col items-center px-6 py-7 text-center`}>
          <span className="relative flex h-16 w-16 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-orange-200/70" />
            <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-brand-orange ring-8 ring-orange-50/60"><Icon name="warehouse" className="h-8 w-8" /></span>
          </span>
          <p className="mt-4 text-[22px] font-extrabold tracking-tight">Waiting for unloading</p>
          <p className="mt-1 text-[14.5px] leading-snug text-slate-500">Unload request sent to the LT team. Please keep your vehicle at the hub.</p>
          <span className="mt-4 rounded-full bg-slate-100 px-3.5 py-1.5 text-[13px] font-bold tabular-nums text-slate-600">Waiting {wait}</span>
        </div>

        <div className={`${CARD} mt-4 overflow-hidden`}>
          <div className="flex items-center gap-3.5 p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="pin" className="h-5 w-5" strokeWidth={2.2} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">Hub</p>
              <p className="truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{open.hubName}</p>
            </div>
            <a href={`https://maps.google.com/?q=${encodeURIComponent(open.hubName)}`} target="_blank" rel="noreferrer" aria-label="Navigate to hub" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900/10 text-slate-900 transition active:scale-95"><Icon name="navigate" className="h-5 w-5" strokeWidth={2.2} /></a>
          </div>
          <div className="flex items-center gap-3.5 border-t border-slate-100 p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600"><Icon name="user" className="h-5 w-5" strokeWidth={2.2} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">Hub contact</p>
              <p className="truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{poc.name}</p>
              <p className="truncate text-[12.5px] font-medium text-slate-500">{poc.role} · {poc.phone}</p>
            </div>
            <a href={`tel:${poc.phone}`} aria-label={`Call ${poc.name}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-orange text-white shadow-[0_8px_18px_-8px_rgba(249,115,22,.7)] transition active:scale-95"><Icon name="phone" className="h-5 w-5" strokeWidth={2.2} /></a>
          </div>
        </div>

        <div className={`${CARD} mt-4 p-4`}>
          <ol>
            {steps.map((st, i) => (
              <li key={st.label} className="flex gap-3.5">
                <span className="flex flex-col items-center">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${st.state === 'done' ? 'bg-emerald-500 text-white' : st.state === 'now' ? 'bg-brand-orange text-white ring-4 ring-orange-100' : 'bg-slate-100 ring-1 ring-slate-200'}`}>
                    {st.state === 'done' && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3.2} />}
                  </span>
                  {i < steps.length - 1 && <span className={`my-1 w-0.5 flex-1 ${st.state === 'done' ? 'bg-emerald-300' : 'bg-slate-200'}`} />}
                </span>
                <div className={`flex min-w-0 flex-1 items-baseline justify-between gap-2 ${i < steps.length - 1 ? 'pb-4' : ''}`}>
                  <p className={`text-[14.5px] font-bold leading-6 ${st.state === 'next' ? 'text-slate-400' : ''}`}>{st.label}</p>
                  <p className="shrink-0 text-[12.5px] font-semibold text-slate-500">{st.at}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className={`${CARD} mt-4 overflow-hidden`}>
          <div className="flex items-baseline justify-between px-4 pb-1 pt-4">
            <h2 className="text-[16px] font-extrabold tracking-tight">To be unloaded</h2>
            <p className="text-[13px] font-semibold text-slate-500">{plural(t.parcels, 'parcel')}{t.kg > 0 ? ` · ${t.kg} kg` : ''}</p>
          </div>
          <div className="divide-y divide-slate-100">
            {ps.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold leading-tight">{p.client}</p>
                  <p className="truncate text-[12.5px] tabular-nums text-slate-500">Docket {docketsOf(p)}</p>
                </div>
                <p className="shrink-0 text-[12.5px] font-bold text-slate-500">{plural(parcelsOf(p), 'parcel')}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-4 px-1 text-[13.5px] leading-snug text-slate-500">Your work for this drop is complete. The hub team will unload and scan the parcels.</p>
        <button onClick={() => navigate('/home', { replace: true })} className={`${GHOST} mt-4`}>{toDo.length > 0 ? 'Continue pickups' : 'Back to home'}</button>
      </>
    ))
  }

  // ---- 2. On the way to the hub ----
  if (open) {
    const ps = dropPickups(open)
    const t = dropTotals(open)
    return frame('Going to hub', `${open.id} · started ${timeOf(open.startedAt)}`, (
      <>
        {hubCard("Drop at")}
        <div className={`${CARD} mt-4 overflow-hidden`}>
          <div className="flex items-baseline justify-between px-4 pb-1 pt-4">
            <h2 className="text-[17px] font-extrabold tracking-tight">In this drop</h2>
            <p className="text-[13px] font-semibold text-slate-500">{plural(ps.length, 'pickup')} · {plural(t.parcels, 'parcel')}</p>
          </div>
          <div className="divide-y divide-slate-100">
            {ps.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold leading-tight">{p.client}</p>
                  <p className="truncate text-[12.5px] tabular-nums text-slate-500">Docket {docketsOf(p)}</p>
                </div>
                <p className="shrink-0 text-[12.5px] font-bold text-slate-500">{plural(parcelsOf(p), 'parcel')}</p>
              </div>
            ))}
          </div>
        </div>
        {toDo.length > 0 && <p className="mt-3 px-1 text-[13px] leading-snug text-slate-500">{plural(toDo.length, 'pickup')} still to do. You can do them after this drop.</p>}
        <button onClick={() => { arriveAtHub(open.id); refresh() }} className={`${CTA} mt-5`}>Arrived at Mini hub<Icon name="chevronRight" className="h-5 w-5" /></button>
        <button onClick={() => { cancelDrop(open.id); refresh() }} className="mt-1 flex h-10 w-full items-center justify-center text-[13px] font-bold text-slate-500 active:opacity-60">Not going to the hub yet? Cancel drop</button>
      </>
    ))
  }

  // ---- 1. Choose what to drop ----
  if (carrying.length === 0) {
    return frame('Drop at hub', hub, (
      <div className={`${CARD} mt-2 px-6 py-10 text-center`}>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-brand-orange"><Icon name="box" className="h-7 w-7" /></span>
        <p className="mt-3 text-[17px] font-extrabold tracking-tight">Nothing to drop right now</p>
        <p className="mt-1 text-[13.5px] text-slate-500">Parcels you have picked up show here. Drop them any time, even before the whole list is done.</p>
        <button onClick={() => navigate('/home')} className={`${GHOST} mt-5`}>Back to home</button>
      </div>
    ))
  }
  const sel = picked ?? carrying.map((p) => p.id)
  const chosen = carrying.filter((p) => sel.includes(p.id))
  const toggle = (id) => setPicked(sel.includes(id) ? sel.filter((k) => k !== id) : [...sel, id])
  const allOn = chosen.length === carrying.length
  return frame('Drop at hub', 'Pick what you are dropping now', (
    <>
      {hubCard("Reporting hub")}
      <div className="mb-3 mt-6 flex items-baseline justify-between">
        <h2 className="text-[20px] font-extrabold tracking-tight">In your vehicle</h2>
        <button onClick={() => setPicked(allOn ? [] : carrying.map((p) => p.id))} className="text-[13.5px] font-bold text-[#C2410C] active:opacity-60">{allOn ? 'Clear' : 'Select all'}</button>
      </div>
      <div className="space-y-3">
        {carrying.map((p) => {
          const on = sel.includes(p.id)
          return (
            <button key={p.id} onClick={() => toggle(p.id)} className={`${CARD} flex w-full items-center gap-3 p-4 text-left transition active:scale-[.99] ${on ? '!border-brand-orange/60 ring-1 ring-brand-orange/30' : ''}`}>
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${on ? 'bg-brand-orange text-white' : 'bg-white text-transparent ring-2 ring-slate-300'}`}><Icon name="check" className="h-4 w-4" strokeWidth={3.4} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{p.client}</span>
                <span className="block truncate text-[12.5px] font-semibold tabular-nums text-slate-500">Docket {docketsOf(p)}</span>
              </span>
              <span className="shrink-0 text-right text-[12.5px] font-bold text-slate-500"><span className="block">{plural(parcelsOf(p), 'parcel')}</span>{kgOf(p) > 0 && <span className="block font-medium">{kgOf(p)} kg</span>}</span>
            </button>
          )
        })}
      </div>
      {toDo.length > 0 && <p className="mt-3 px-1 text-[13px] leading-snug text-slate-500">{plural(toDo.length, 'pickup')} still to do. You can drop now and carry on with them after.</p>}
      <button disabled={chosen.length === 0} onClick={() => { startDrop(sel); setPicked(null); refresh() }} className={`${CTA} mt-5`}>Start drop{chosen.length > 0 && <span className="text-[14px] font-semibold text-white/80">· {plural(chosen.length, 'pickup')}</span>}<Icon name="chevronRight" className="h-5 w-5" /></button>
      <button onClick={() => navigate('/home')} className={`${GHOST} mt-3`}>Back to home</button>
    </>
  ))
}
