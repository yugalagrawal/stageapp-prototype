import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { getPickup, minDockets, docketCount, setDocketCount, docketSlots, allDocketsCreated, setDocketFailed, PICKUP_STATUS } from '../data/prs'
import { fmtDocket } from '../data/docketKit'
import { hasDraft } from '../data/docketDrafts'

// After Start Pickup: how many dockets? Prefilled with the minimum (consignees booked on the pickup);
// the driver can add more. Then one "Create docket" per consignee.
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'

export default function DocketsPlan() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [, bump] = useState(0)
  const [q, setQ] = useState('')
  const [reasonOpen, setReasonOpen] = useState(false)
  const p = getPickup(id)
  if (!p) return null
  const min = minDockets(p)
  const count = docketCount(p)
  const slots = docketSlots(p)
  const made = slots.filter((s) => s.done).length
  const fail = (i, v) => { setDocketFailed(id, i, v); bump((x) => x + 1) }
  const all = allDocketsCreated(p)
  const set = (n) => { setDocketCount(id, n); bump((x) => x + 1) }
  const locked = made > 0 // once a docket exists the count can only grow
  const nameOf = (sl) => (sl.done ? sl.done.consignee?.name : null) || sl.booked || 'Consignee yet to be added'
  const query = q.trim().toLowerCase()
  const byWeb = (sl) => sl.done?.createdVia?.source === 'web'
  const filtered = query ? slots.filter((sl) => nameOf(sl).toLowerCase().includes(query) || String(sl.index + 1) === query) : slots
  const shown = filtered.filter((sl) => !byWeb(sl))
  const existing = filtered.filter(byWeb)

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <button onClick={() => navigate("/home")} aria-label="Back" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <h1 className="relative mt-4 text-[30px] font-extrabold leading-tight tracking-tight">How many dockets?</h1>
          <p className="relative text-[15px] font-medium text-slate-500">{p.id} · {p.client}</p>
        </div>

        <div className="relative -mt-6 space-y-5 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          {/* count */}
          <div className={`${CARD} flex items-center justify-between p-4`}>
            <div>
              <p className="text-[15px] font-bold">Dockets</p>
              <p className="text-[13px] text-slate-500">{min > 1 ? `Minimum ${min} · ${min} consignees booked` : 'Minimum 1'}</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => set(count - 1)} disabled={count <= min || (locked && count <= made)} aria-label="Fewer" className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-50 text-[22px] font-bold text-brand-orange-dark ring-1 ring-orange-100 transition active:scale-95 disabled:opacity-35">−</button>
              <span className="w-8 text-center text-[28px] font-extrabold tabular-nums">{count}</span>
              <button onClick={() => set(count + 1)} aria-label="More" className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-orange text-[22px] font-bold text-white shadow-[0_6px_14px_-6px_rgba(217,79,28,.7)] transition active:scale-95">+</button>
            </div>
          </div>

          {/* one per consignee */}
          <div>
            <h2 className="mb-3 text-[18px] font-extrabold tracking-tight">Consignee dockets <span className="text-[14px] font-semibold text-slate-400">{made} of {count} created</span></h2>
            <label className="mb-3 flex h-12 items-center gap-2.5 rounded-2xl bg-white px-4 shadow-soft ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-orange">
              <Icon name="search" className="h-[18px] w-[18px] shrink-0 text-slate-400" strokeWidth={2} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search consignee" className="min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:font-normal placeholder:text-slate-400" />
              {q && <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Icon name="x" className="h-3.5 w-3.5" strokeWidth={2.4} /></button>}
            </label>
            <div className="space-y-3">
              {shown.length === 0 && existing.length === 0 && <p className="py-6 text-center text-[15px] font-medium text-slate-500">No consignee found</p>}
              {shown.map((sl) => (
                <div key={sl.index} onClick={sl.done?.docket ? () => navigate(`/pickup/${id}/docket/${sl.index}`) : undefined} className={`${sl.done?.docket ? 'cursor-pointer active:bg-slate-50 ' : ''}${sl.booked || sl.done || sl.failed ? CARD : 'rounded-3xl border border-dashed border-slate-300 bg-slate-50/70'} p-4`}>
                  <div className="flex items-center gap-3.5">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${sl.done ? 'bg-emerald-50 text-emerald-600' : sl.failed ? 'bg-slate-100 text-rose-600' : (sl.booked ? 'bg-amber-50 text-amber-600' : 'bg-white text-slate-400 ring-1 ring-slate-200')}`}>
                      <Icon name={sl.done ? 'check' : sl.failed ? 'x' : sl.booked ? 'clock' : 'plus'} className="h-5 w-5" strokeWidth={2.4} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{sl.booked && !sl.done ? sl.booked.split(',')[0] : nameOf(sl)}</span>
                      {(sl.done || sl.failed || hasDraft(id, sl.index) || (sl.booked || '').includes(',')) && (
                        <span className={`block truncate text-[13px] ${sl.failed ? 'font-semibold text-rose-600' : !sl.done && hasDraft(id, sl.index) ? 'font-semibold text-amber-600' : 'text-slate-500'}`}>{sl.done ? `Docket ${fmtDocket(sl.done.docketNumber)}` : sl.failed ? 'Docket failed' : hasDraft(id, sl.index) ? 'In progress · saved' : sl.booked.split(',').slice(1).join(',').trim()}</span>
                      )}
                    </span>
                    {sl.done?.docket && <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" strokeWidth={2.4} />}
                  </div>
                  {!sl.done && !sl.failed && (
                    <div className="mt-3 flex items-center gap-2">
                      <button onClick={() => setReasonOpen(true)} className="h-11 rounded-xl bg-slate-100 px-4 text-[13.5px] font-bold text-rose-600 transition active:scale-95 active:bg-slate-200">Mark Fail</button>
                      <button onClick={() => navigate(`/pickup/${id}/details?slot=${sl.index}`)} className="h-11 flex-1 rounded-xl bg-brand-orange text-[15px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]">{hasDraft(id, sl.index) ? 'Continue' : 'Create docket'}</button>
                    </div>
                  )}
                  {sl.failed && (
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span className="text-[13px] font-semibold text-rose-600">Marked failed</span>
                      <button onClick={() => fail(sl.index, false)} className="shrink-0 rounded-lg bg-slate-100 px-3 py-1.5 text-[12.5px] font-bold text-brand-navy transition active:scale-95 active:bg-slate-200">Undo</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {existing.length > 0 && (
            <div>
              <h2 className="mb-3 text-[18px] font-extrabold tracking-tight">Already created <span className="text-[14px] font-semibold text-slate-400">{existing.length}</span></h2>
              <div className="space-y-3">
                {existing.map((sl) => (
                  <div key={sl.index} className={`${CARD} p-4`}>
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Icon name="check" className="h-5 w-5" strokeWidth={2.6} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{nameOf(sl)}</span>
                        <span className="block truncate text-[13px] text-slate-500">Docket {fmtDocket(sl.done.docketNumber)}</span>
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <span className="min-w-0">
                        <span className="block text-[11.5px] font-semibold uppercase tracking-wide text-slate-400">Created by</span>
                        <span className="block truncate text-[14px] font-bold">{sl.done.createdVia.name}</span>
                      </span>
                      <a href={`tel:${sl.done.createdVia.phone}`} aria-label={`Call ${sl.done.createdVia.name}`} className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-brand-navy/10 px-3.5 text-[13.5px] font-bold tabular-nums text-brand-navy transition active:scale-95 active:bg-brand-navy/20"><Icon name="phone" className="h-4 w-4" strokeWidth={2.2} />{sl.done.createdVia.phone}</a>
                    </div>
                    {sl.failed ? (
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <span className="text-[13px] font-semibold text-rose-600">Marked failed</span>
                        <button onClick={() => fail(sl.index, false)} className="shrink-0 rounded-lg bg-slate-100 px-3 py-1.5 text-[12.5px] font-bold text-brand-navy transition active:scale-95 active:bg-slate-200">Undo</button>
                      </div>
                    ) : (
                      <div className="mt-3 flex items-center gap-2">
                        <button onClick={() => setReasonOpen(true)} className="h-11 rounded-xl bg-slate-100 px-4 text-[13.5px] font-bold text-rose-600 transition active:scale-95 active:bg-slate-200">Mark Fail</button>
                        <button onClick={() => navigate(`/pickup/${id}/print-labels`)} className="flex h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-brand-orange text-[15px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]">View &amp; Scan<Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.6} /></button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {all && p.status === PICKUP_STATUS.LABEL_PENDING && (
        <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
          <button onClick={() => navigate(`/pickup/${id}/print-labels`)} className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]">Print Stickers<Icon name="chevronRight" className="h-6 w-6" /></button>
        </div>
      )}
      {reasonOpen && (
        <div className="absolute inset-0 z-30 flex items-end bg-slate-900/40" onClick={() => setReasonOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full rounded-t-3xl bg-white px-5 pb-8 pt-5 text-brand-navy">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[19px] font-extrabold tracking-tight">Select reason</h3>
              <button type="button" onClick={() => setReasonOpen(false)} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Icon name="x" className="h-5 w-5" strokeWidth={2.4} /></button>
            </div>
            <p className="py-10 text-center text-[22px] font-extrabold tracking-tight text-slate-300">Coming soon</p>
          </div>
        </div>
      )}
    </div>
  )
}
