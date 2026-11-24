import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getPartner } from '../../data/session'
import { assignPrs, canReassign, driverBlockReason, getPrsById, isPickupDone, PRS_STATE_LABEL } from '../../data/prs'
import { getDriversWithRuns } from './shared'
import PrimaryNav from '../../components/PrimaryNav'
import StatusBadge from '../../components/StatusBadge'
import Icon from '../../components/Icon'
import { Avatar } from '../../components/ui'

const REASONS = ['Driver unavailable', 'Vehicle issue', 'Route change', 'Other']
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
const PILL = {
  unassigned: 'bg-rose-50 text-rose-600',
  not_started: 'bg-slate-100 text-slate-600',
  in_progress: 'bg-orange-50 text-brand-orange-dark',
  completed: 'bg-emerald-50 text-emerald-700',
}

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

const Section = ({ title, note, children }) => (
  <section className="mt-7">
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-[20px] font-extrabold tracking-tight">{title}</h2>
      {note && <p className="text-[13.5px] font-medium text-slate-500">{note}</p>}
    </div>
    {children}
  </section>
)

export default function PrsDetail() {
  const { id } = useParams()
  const me = getPartner()
  const navigate = useNavigate()
  const [, force] = useState(0)
  const [sheet, setSheet] = useState(false)
  const [picked, setPicked] = useState(null)
  const [reason, setReason] = useState(null)
  const [allLog, setAllLog] = useState(false)
  const prs = getPrsById(id)

  const shell = (inner) => (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-[#FBFAF8] pb-[22px] pt-[54px] text-brand-navy">
      {inner}
      <PrimaryNav fresh />
    </div>
  )

  if (!prs || prs.partnerId !== me.partnerId) {
    return shell(<p className="flex-1 py-24 text-center text-[15px] text-slate-500">Run sheet not found.</p>)
  }

  const drivers = getDriversWithRuns(me.partnerId)
  const driver = drivers.find((d) => d.driverId === prs.driverId)
  const editable = canReassign(prs.id)
  const pickedDriver = drivers.find((d) => d.driverId === picked)
  const swapWith = pickedDriver?.prs && pickedDriver.prs.id !== prs.id ? pickedDriver.prs.id : null
  const midRun = prs.state === 'in_progress'
  const current = prs.pickups.find((p) => !isPickupDone(p))
  const log = [...prs.log].reverse()
  const shownLog = allLog ? log : log.slice(0, 3)

  function openSheet() { setPicked(null); setReason(null); setSheet(true) }
  function confirm() {
    assignPrs(prs.id, picked, { reason, by: me.name })
    setSheet(false)
    force((n) => n + 1)
  }

  return shell(
    <>
      <div className="no-scrollbar flex-1 overflow-y-auto">
        {/* header */}
        <div className="relative bg-[#FBFAF8] px-5 pb-14 pt-2">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} aria-label="Back" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
            <div className="min-w-0 flex-1">
              <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">{prs.id}</h1>
              <p className="truncate text-[13px] font-medium text-slate-500">{prs.hubName}</p>
            </div>
            <span className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold ${PILL[prs.state]}`}>{PRS_STATE_LABEL[prs.state]}</span>
          </div>
        </div>

        <div className="relative -mt-9 rounded-t-[32px] bg-[#FBFAF8] px-5 pb-8">
          {/* progress */}
          <div className={`${CARD} -mt-10 overflow-hidden shadow-[0_16px_34px_-14px_rgba(249,115,22,.35)]`}>
            <div className="flex items-center gap-4 p-4">
              <Ring pct={prs.pct} />
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-bold leading-tight tracking-tight">Pickups done</p>
                <p className="mt-1 text-[32px] font-extrabold leading-none tracking-tight">{prs.done}<span className="text-[22px] font-semibold text-slate-400">/{prs.total}</span></p>
                <p className="mt-1.5 truncate text-[12.5px] text-slate-500">Generated {prs.generatedAt} · by LT</p>
              </div>
            </div>
            <div className="flex divide-x divide-slate-100 border-t border-slate-100">
              <div className="flex-1 py-3 text-center"><p className="text-[22px] font-extrabold leading-none tracking-tight">{prs.weightKg}<span className="text-[14px] font-semibold text-slate-400"> kg</span></p><p className="mt-1 text-[12px] font-medium text-slate-500">Weight</p></div>
              <div className="flex-1 py-3 text-center"><p className={`text-[22px] font-extrabold leading-none tracking-tight ${prs.exceptions ? 'text-rose-600' : ''}`}>{prs.exceptions}</p><p className={`mt-1 text-[12px] ${prs.exceptions ? 'font-bold text-rose-600' : 'font-medium text-slate-500'}`}>Exceptions</p></div>
              <div className="flex-1 py-3 text-center"><p className="text-[22px] font-extrabold leading-none tracking-tight">{prs.total}</p><p className="mt-1 text-[12px] font-medium text-slate-500">Stops</p></div>
            </div>
          </div>

          {/* driver */}
          <Section title="Driver">
            <div className={`${CARD} p-4`}>
              <div className="flex items-center gap-3.5">
                <Avatar name={driver?.name} unassigned={!driver} size="w-12 h-12" />
                <div className="min-w-0 flex-1">
                  {driver ? (
                    <>
                      <p className="truncate text-[17px] font-extrabold leading-tight tracking-tight">{driver.name}</p>
                      <p className="mt-1 flex items-center gap-2 text-[12.5px] text-slate-500">
                        <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[11.5px] font-extrabold tracking-wide text-slate-800 ring-1 ring-amber-300">{driver.vehicle}</span>
                        <span className="tabular-nums">{driver.mobile}</span>
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-[17px] font-extrabold leading-tight tracking-tight">No driver yet</p>
                      <p className="mt-0.5 text-[12.5px] text-slate-500">No on-duty driver was available</p>
                    </>
                  )}
                </div>
                {driver && <a href={`tel:${driver.mobile}`} aria-label={`Call ${driver.name}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50 text-brand-orange ring-1 ring-orange-100 active:scale-95"><Icon name="phone" className="h-5 w-5" strokeWidth={2.2} /></a>}
              </div>
              {editable && (
                <button onClick={openSheet} className={`mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[15px] font-bold transition active:scale-[.98] ${driver ? 'bg-white text-slate-800 ring-1 ring-slate-300 active:bg-slate-50' : 'bg-brand-orange text-white shadow-[0_8px_18px_-8px_rgba(249,115,22,.6)]'}`}>
                  <Icon name="swap" className="h-[18px] w-[18px]" strokeWidth={2.2} />{driver ? 'Switch driver' : 'Assign driver'}
                </button>
              )}
              {driver && editable && midRun && <p className="mt-2.5 text-[12.5px] leading-snug text-slate-500">Run is in progress. Done pickups stay as they are; the new driver continues the rest.</p>}
            </div>
          </Section>

          {/* stops as a route */}
          <Section title="Pickups" note={`${prs.total} stops`}>
            <ol>
              {prs.pickups.map((p, i) => {
                const done = isPickupDone(p)
                const isCurrent = current?.id === p.id && prs.state === 'in_progress'
                const last = i === prs.pickups.length - 1
                return (
                  <li key={p.id} className="relative flex gap-3.5">
                    <div className="flex w-9 shrink-0 flex-col items-center">
                      <span className={`z-10 flex h-9 w-9 items-center justify-center rounded-full text-[14px] font-extrabold ${done ? 'bg-emerald-500 text-white' : isCurrent ? 'bg-brand-orange text-white shadow-[0_8px_18px_-6px_rgba(249,115,22,.7)]' : 'bg-white text-slate-500 ring-1 ring-slate-300'}`}>
                        {done ? <Icon name="check" className="h-[18px] w-[18px]" strokeWidth={3} /> : p.sequence}
                      </span>
                      {!last && <span className={`w-[3px] flex-1 rounded-full ${done ? 'bg-emerald-300' : 'bg-slate-200'}`} />}
                    </div>
                    <div className={`${CARD} mb-3 min-w-0 flex-1 p-3.5 ${isCurrent ? '!border-brand-orange' : ''}`}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 flex-1 truncate text-[16px] font-extrabold leading-tight tracking-tight">{p.client}</p>
                        <StatusBadge pickup={p} />
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-[12.5px] text-slate-500"><Icon name="clock" className="h-3.5 w-3.5" strokeWidth={2} />{p.slot}</p>
                      <p className="mt-0.5 text-[12.5px] font-semibold text-slate-600">{p.packagesCount ?? p.packagesEstimate} pkgs · {p.estWeightKg} kg</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </Section>

          {/* activity */}
          <Section title="Activity">
            <div className={`${CARD} px-4 py-2`}>
              {shownLog.map((l, i) => (
                <div key={i} className="flex gap-3 py-3">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-orange" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold leading-snug">{l.text}</p>
                    <p className="mt-0.5 text-[12px] text-slate-500">{l.by} · {l.at}{l.reason ? ` · ${l.reason}` : ''}</p>
                  </div>
                </div>
              ))}
              {log.length > 3 && <button onClick={() => setAllLog((v) => !v)} className="w-full border-t border-slate-100 py-3 text-center text-[13.5px] font-bold text-brand-orange-dark">{allLog ? 'Show less' : `Show all ${log.length}`}</button>}
            </div>
          </Section>
        </div>
      </div>

      {sheet && (
        <div className="absolute inset-0 z-30 flex flex-col justify-end bg-slate-900/40">
          <button type="button" aria-label="Close" className="flex-1" onClick={() => setSheet(false)} />
          <div className="max-h-[86%] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-6 pt-3">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200" />
            <h2 className="text-[22px] font-extrabold tracking-tight">{driver ? 'Switch driver' : 'Assign driver'}</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">{prs.id} · {prs.hubName}</p>

            <div className="mt-4 space-y-2.5">
              {drivers.filter((d) => d.driverId !== prs.driverId).map((d) => {
                const block = driverBlockReason(prs.id, d.driverId)
                const on = picked === d.driverId
                const hint = block || (d.prs ? `On ${d.prs.id} · will swap` : 'Available')
                return (
                  <button key={d.driverId} disabled={!!block} onClick={() => setPicked(d.driverId)} className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition ${on ? 'border-brand-orange bg-orange-50/60' : 'border-slate-200 bg-white'} ${block ? 'opacity-50' : 'active:bg-slate-50'}`}>
                    <Avatar name={d.name} size="w-11 h-11" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15.5px] font-bold leading-tight">{d.name}</span>
                      <span className="block truncate text-[12.5px] text-slate-500">{d.vehicle} · {hint}</span>
                    </span>
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${on ? 'border-brand-orange bg-brand-orange text-white' : 'border-slate-300'}`}>
                      {on && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                )
              })}
            </div>

            {swapWith && (
              <p className="mt-3 flex items-start gap-2 rounded-2xl bg-slate-50 p-3 text-[12.5px] leading-snug text-slate-600">
                <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                {pickedDriver.name.split(' ')[0]} will take {prs.id} and {driver ? driver.name.split(' ')[0] : 'no one'} will take {swapWith}.
              </p>
            )}

            <p className="mb-2 mt-5 text-[14px] font-bold">Reason</p>
            <div className="flex flex-wrap gap-2">
              {REASONS.map((r) => (
                <button key={r} onClick={() => setReason(r)} className={`rounded-full border px-4 py-2 text-[13.5px] font-bold transition ${reason === r ? 'border-brand-orange bg-[#FDEBDD] text-[#C2410C]' : 'border-slate-200 bg-white text-slate-600'}`}>{r}</button>
              ))}
            </div>

            <button disabled={!picked || !reason} onClick={confirm} className="mt-6 flex h-14 w-full items-center justify-center rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,.6)] transition active:scale-[.98] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none">
              {picked && reason ? `${swapWith ? 'Swap with' : 'Assign to'} ${pickedDriver.name.split(' ')[0]}` : picked ? 'Select a reason' : 'Select a driver'}
            </button>
            <button onClick={() => setSheet(false)} className="mt-1 h-11 w-full text-[14.5px] font-bold text-slate-500">Cancel</button>
          </div>
        </div>
      )}
    </>,
  )
}
