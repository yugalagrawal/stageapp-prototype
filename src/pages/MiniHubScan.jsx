import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  getPickups, getActivePrs, getCarrying, getOpenDrop, getDrop, dropPickups, dropPacks, dropProgress, startDrop, cancelDrop, arriveAtHub,
  scanNextAtHub, flagHubPack, unflagHubPack, completeDrop, isClosedOut, isPickupDone, DROP_STAGE,
} from '../data/prs'
import TopBar from '../components/TopBar'
import BottomNav from '../components/BottomNav'
import Icon from '../components/Icon'
import Ring from '../components/Ring'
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
// choose the pickups -> travel to the hub -> "Arrived at Mini hub" -> scan every parcel in -> receipt.
export default function MiniHubScan() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [, bump] = useState(0)
  const refresh = () => bump((n) => n + 1)
  const prs = getActivePrs()
  const open = getOpenDrop()
  const receipt = params.get('receipt') && getDrop(params.get('receipt'))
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

  // ---- 4. Receipt: the drop is done ----
  if (receipt) {
    const ps = dropPickups(receipt)
    const pr = dropProgress(receipt)
    const allClear = toDo.length === 0 && getCarrying().length === 0
    return frame('Drop complete', `${receipt.id} · ${timeOf(receipt.completedAt)}`, (
      <>
        <div className={`${CARD} flex flex-col items-center px-6 py-8 text-center`}>
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60"><Icon name="checkCircle" className="h-9 w-9" /></span>
          <p className="mt-4 text-[22px] font-extrabold tracking-tight">Handed over at hub</p>
          <p className="mt-1 text-[14.5px] text-slate-500">{receipt.hubName}</p>
          <div className="mt-5 grid w-full grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 pt-4">
            <div><p className="text-[22px] font-extrabold leading-none">{ps.length}</p><p className="mt-1 text-[12px] font-medium text-slate-500">Pickups</p></div>
            <div><p className="text-[22px] font-extrabold leading-none">{pr.scanned}</p><p className="mt-1 text-[12px] font-medium text-slate-500">Scanned in</p></div>
            <div><p className={`text-[22px] font-extrabold leading-none ${pr.issues ? 'text-rose-600' : ''}`}>{pr.issues}</p><p className="mt-1 text-[12px] font-medium text-slate-500">Issues</p></div>
          </div>
        </div>
        <div className={`${CARD} mt-4 divide-y divide-slate-100 overflow-hidden`}>
          {ps.map((p) => {
            const bad = dropPacks(p).filter((x) => x.hubIssue).length
            return (
              <div key={p.id} className="flex items-center gap-3 px-4 py-3.5">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${bad ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}><Icon name={bad ? 'alert' : 'check'} className="h-[18px] w-[18px]" strokeWidth={2.6} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold leading-tight">{p.client}</p>
                  <p className="truncate text-[12.5px] tabular-nums text-slate-500">Docket {docketsOf(p)}</p>
                </div>
                <p className={`shrink-0 text-[12.5px] font-bold ${bad ? 'text-rose-600' : 'text-slate-500'}`}>{bad ? `${bad} issue${bad > 1 ? 's' : ''}` : plural(dropPacks(p).length, 'parcel')}</p>
              </div>
            )
          })}
        </div>
        {pr.issues > 0 && <p className="mt-3 px-1 text-[13px] leading-snug text-slate-500">Missing or damaged parcels are reported to Ops. They will follow up with you.</p>}
        {!allClear && (toDo.length > 0 || carrying.length > 0) && (
          <p className="mt-4 px-1 text-[14px] font-semibold leading-snug text-slate-600">
            {carrying.length > 0 && `${plural(carrying.length, 'pickup')} still in your vehicle. `}{toDo.length > 0 && `${plural(toDo.length, 'pickup')} still to do. `}Drop {carrying.length + toDo.length > 1 ? 'them' : 'it'} on another trip.
          </p>
        )}
        <button onClick={() => navigate('/home', { replace: true })} className={`${CTA} mt-5`}>{allClear ? `${prs.id} complete · Back to home` : 'Continue pickups'}<Icon name="chevronRight" className="h-5 w-5" /></button>
      </>
    ))
  }

  // ---- 3. Arrived: scan every parcel in ----
  if (open && open.stage === DROP_STAGE.ARRIVED) {
    const ps = dropPickups(open)
    const pr = dropProgress(open)
    const pct = pr.total ? Math.round((pr.done / pr.total) * 100) : 0
    return frame('Scan at hub', `${open.id} · ${hub}`, (
      <>
        <div className={`${CARD} flex items-center gap-4 p-4 shadow-[0_16px_34px_-16px_rgba(249,115,22,.35)]`}>
          <Ring pct={pct} />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold leading-tight">Parcels scanned in</p>
            <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight">{pr.done}<span className="text-[20px] font-semibold text-slate-400">/{pr.total}</span></p>
          </div>
          {pr.issues > 0 && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[12px] font-bold text-rose-600">{plural(pr.issues, 'issue')}</span>}
        </div>

        <div className="mt-5 space-y-3">
          {ps.map((p) => {
            const packs = dropPacks(p)
            const left = packs.filter((x) => !x.hubScanned && !x.hubIssue)
            const finished = left.length === 0
            return (
              <div key={p.id} className={`${CARD} overflow-hidden`}>
                <div className="flex items-center gap-3 p-4 pb-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${finished ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-brand-orange'}`}>{finished ? <Icon name="check" className="h-[18px] w-[18px]" strokeWidth={2.8} /> : <Icon name="box" className="h-[18px] w-[18px]" />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-extrabold leading-tight tracking-tight">{p.client}</p>
                    <p className="truncate text-[12.5px] font-semibold tabular-nums text-slate-500">Docket {docketsOf(p)}</p>
                  </div>
                  <p className="shrink-0 text-[13px] font-bold tabular-nums text-slate-500">{packs.length - left.length}/{packs.length}</p>
                </div>
                <div className="divide-y divide-slate-100 border-t border-slate-100">
                  {packs.map((x) => (
                    <div key={x.packId} className="flex items-center gap-2.5 px-4 py-2.5">
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${x.hubScanned ? 'bg-emerald-500 text-white' : x.hubIssue ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-400 ring-1 ring-slate-200'}`}>
                        {x.hubScanned ? <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3.2} /> : x.hubIssue ? <Icon name="x" className="h-3.5 w-3.5" strokeWidth={3.2} /> : null}
                      </span>
                      <p className={`min-w-0 flex-1 truncate text-[14px] font-bold tabular-nums ${x.hubScanned || x.hubIssue ? 'text-slate-500' : ''}`}>{x.packId}</p>
                      {x.hubIssue ? (
                        <button onClick={() => { unflagHubPack(open.id, x.packId); refresh() }} className="text-[12.5px] font-bold text-rose-600 active:opacity-60">{x.hubIssue === 'missing' ? 'Missing' : 'Damaged'} · Undo</button>
                      ) : !x.hubScanned && (
                        <span className="flex shrink-0 gap-1.5">
                          {[['missing', 'Missing'], ['damaged', 'Damaged']].map(([k, label]) => (
                            <button key={k} onClick={() => { flagHubPack(open.id, x.packId, k); refresh() }} className="rounded-full px-2.5 py-1 text-[12px] font-bold text-rose-600 ring-1 ring-rose-200 transition active:bg-rose-50">{label}</button>
                          ))}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {pr.left > 0 ? (
          <button onClick={() => { scanNextAtHub(open.id); refresh() }} className={`${CTA} mt-5`}><Icon name="scan" className="h-6 w-6" strokeWidth={2.2} />Scan parcel<span className="text-[14px] font-semibold text-white/80">· {pr.left} left</span></button>
        ) : (
          <button onClick={() => { const d = completeDrop(open.id); if (d) navigate(`/mini-hub-scan?receipt=${d.id}`, { replace: true }) }} className={`${CTA} mt-5`}>Complete drop<Icon name="chevronRight" className="h-5 w-5" /></button>
        )}
        <p className="mt-3 px-1 text-center text-[13px] text-slate-500">Scan each parcel label. If a parcel is not with you or is damaged, mark it.</p>
      </>
    ))
  }

  // ---- 2. On the way to the hub ----
  if (open) {
    const ps = dropPickups(open)
    const pr = dropProgress(open)
    return frame('Going to hub', `${open.id} · started ${timeOf(open.startedAt)}`, (
      <>
        {hubCard("Drop at")}
        <div className={`${CARD} mt-4 overflow-hidden`}>
          <div className="flex items-baseline justify-between px-4 pb-1 pt-4">
            <h2 className="text-[17px] font-extrabold tracking-tight">In this drop</h2>
            <p className="text-[13px] font-semibold text-slate-500">{plural(ps.length, 'pickup')} · {plural(pr.total, 'parcel')}</p>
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
