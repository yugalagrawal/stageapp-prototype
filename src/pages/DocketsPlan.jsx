import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { getPickup, minDockets, docketCount, setDocketCount, docketSlots, finishDockets, PICKUP_STATUS } from '../data/prs'
import { fmtDocket, isPlausibleEwayBillNumber } from '../data/docketKit'
import { hasDraft, getDraft, draftKey } from '../data/docketDrafts'

// After Start Pickup: e-way bill first. The driver enters one e-way bill per docket; the consignee comes
// from the bill and is matched to the consignees booked on the pickup (shown as "still to raise").
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'

const norm = (x) => String(x ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
const first = (x) => String(x || '').split(',')[0]
const fmtBill = (n) => String(n || '').replace(/(\d{4})(?=\d)/g, '$1 ')

export default function DocketsPlan() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [, bump] = useState(0)
  const [bill, setBill] = useState('')
  const [reasonOpen, setReasonOpen] = useState(false)
  const [doneAsk, setDoneAsk] = useState(false)
  const p = getPickup(id)
  if (!p) return null
  const slots = docketSlots(p)
  const made = slots.filter((s) => s.done)
  const byWeb = (sl) => sl.done?.createdVia?.source === 'web'
  const expected = Math.max(minDockets(p), made.length)
  const billOf = (sl) => sl.done?.docket?.ewayBillNo || sl.done?.ewayBillNo || ''
  const progress = slots.filter((s) => !s.done && !s.failed && hasDraft(id, s.index))
  // Booked consignees whose bill has not been raised yet (matched by name) and that were not failed.
  const waiting = (p.bookedConsignees || []).filter((b) => !made.some((sl) => norm(first(sl.done.consignee?.name)) === norm(first(b))))

  // The next docket goes to the first free slot (grows the count when every slot is used).
  const freeSlot = () => {
    const f = slots.find((s) => !s.done && !s.failed && !hasDraft(id, s.index))
    if (f) return f.index
    setDocketCount(id, docketCount(p) + 1)
    return slots.length
  }
  const go = (qs) => navigate(`/pickup/${id}/details?slot=${freeSlot()}${qs}`)
  const ready = isPlausibleEwayBillNumber(bill)

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <button onClick={() => navigate("/home")} aria-label="Back" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <h1 className="relative mt-4 text-[30px] font-extrabold leading-tight tracking-tight">Dockets</h1>
          <p className="relative text-[15px] font-medium text-slate-500">{p.id} · {p.client}</p>
        </div>

        <div className="relative -mt-6 space-y-6 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          {/* e-way bill first */}
          <div className={`${CARD} space-y-3 p-4`}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-[18px] font-extrabold tracking-tight">E-way bill</h2>
              <span className="text-[13px] font-semibold text-slate-500">Expected {expected} · Raised <span className="text-brand-navy">{made.length}</span></span>
            </div>
            <p className="text-[13.5px] leading-snug text-slate-500">One docket for each e-way bill.</p>
            <div className="relative">
              <input value={fmtBill(bill)} onChange={(e) => setBill(e.target.value.replace(/\D/g, '').slice(0, 12))} inputMode="numeric" aria-label="E-way bill number" placeholder="12-digit e-way bill number"
                className="h-14 w-full rounded-2xl bg-slate-50 pl-4 pr-[104px] text-[17px] font-bold tabular-nums tracking-wide outline-none ring-1 ring-slate-200 placeholder:text-[15px] placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-brand-orange" />
              <button disabled={!ready} onClick={() => go(`&bill=${bill}`)} className="absolute right-2 top-2 h-10 rounded-xl bg-brand-orange px-4 text-[15px] font-bold text-white transition active:scale-95 disabled:bg-slate-200 disabled:text-slate-400">Fetch</button>
            </div>
            <button onClick={() => go('&nobill=1')} className="text-[13px] font-semibold text-rose-600 underline underline-offset-2">No e-way bill?</button>
          </div>

          {progress.length > 0 && (
            <div>
              <h2 className="mb-3 text-[18px] font-extrabold tracking-tight">In progress <span className="text-[14px] font-semibold text-slate-400">{progress.length}</span></h2>
              <div className="space-y-3">
                {progress.map((sl) => {
                  const d = getDraft(draftKey(id, sl.index))
                  return (
                    <div key={sl.index} className={`${CARD} flex items-center gap-3.5 p-4`}>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><Icon name="clock" className="h-5 w-5" strokeWidth={2.4} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{d.ewayBillNo ? fmtBill(d.ewayBillNo) : 'No e-way bill'}</span>
                        <span className="block truncate text-[13px] font-semibold text-amber-600">{d.consigneeName ? first(d.consigneeName) + ' · saved' : 'Saved'}</span>
                      </span>
                      <button onClick={() => navigate(`/pickup/${id}/details?slot=${sl.index}`)} className="h-11 shrink-0 rounded-xl bg-brand-orange px-5 text-[15px] font-bold text-white transition active:scale-95">Continue</button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {made.length > 0 && (
            <div>
              <h2 className="mb-3 text-[18px] font-extrabold tracking-tight">Raised <span className="text-[14px] font-semibold text-slate-400">{made.length}</span></h2>
              <div className="space-y-3">
                {made.map((sl) => {
                  const web = byWeb(sl)
                  return (
                    <div key={sl.index} onClick={!web && sl.done.docket ? () => navigate(`/pickup/${id}/docket/${sl.index}`) : undefined} className={`${CARD} p-4 ${!web && sl.done.docket ? 'cursor-pointer active:bg-slate-50' : ''}`}>
                      <div className="flex items-center gap-3.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><Icon name="check" className="h-5 w-5" strokeWidth={2.6} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{first(sl.done.consignee?.name) || 'Consignee'}</span>
                          <span className="block truncate text-[13px] text-slate-500">Docket {fmtDocket(sl.done.docketNumber)}{billOf(sl) ? ` · Bill ${fmtBill(billOf(sl))}` : ''}</span>
                        </span>
                        {!web && sl.done.docket && <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" strokeWidth={2.4} />}
                      </div>
                      {web && (
                        <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                          <span className="min-w-0">
                            <span className="block text-[11.5px] font-semibold uppercase tracking-wide text-slate-400">Created by</span>
                            <span className="block truncate text-[14px] font-bold">{sl.done.createdVia.name}</span>
                          </span>
                          <a href={`tel:${sl.done.createdVia.phone}`} aria-label={`Call ${sl.done.createdVia.name}`} className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-brand-navy/10 px-3.5 text-[13.5px] font-bold tabular-nums text-brand-navy transition active:scale-95 active:bg-brand-navy/20"><Icon name="phone" className="h-4 w-4" strokeWidth={2.2} />{sl.done.createdVia.phone}</a>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {waiting.length > 0 && (
            <div>
              <h2 className="mb-1 text-[18px] font-extrabold tracking-tight">Still to raise <span className="text-[14px] font-semibold text-slate-400">{waiting.length}</span></h2>
              <p className="mb-3 text-[13.5px] text-slate-500">Consignees booked on this pickup. Enter their e-way bill above.</p>
              <div className="space-y-2.5">
                {waiting.map((name) => (
                  <div key={name} className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><Icon name="clock" className="h-[18px] w-[18px]" strokeWidth={2.4} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15.5px] font-bold leading-tight">{first(name)}</span>
                      {name.includes(',') && <span className="block truncate text-[12.5px] text-slate-500">{name.split(',').slice(1).join(',').trim()}</span>}
                    </span>
                    <button onClick={() => setReasonOpen(true)} className="h-9 shrink-0 rounded-lg bg-white px-3 text-[13px] font-bold text-rose-600 ring-1 ring-slate-200 transition active:scale-95">Mark Fail</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {p.status === PICKUP_STATUS.LABEL_PENDING && (
        <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
          <button onClick={() => navigate(`/pickup/${id}/print-labels`)} className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]">Print Stickers<Icon name="chevronRight" className="h-6 w-6" /></button>
        </div>
      )}
      {p.status !== PICKUP_STATUS.LABEL_PENDING && made.length > 0 && (
        <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
          <button onClick={() => (waiting.length > 0 ? setDoneAsk(true) : (finishDockets(id), navigate(`/pickup/${id}/print-labels`)))} className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]">Mark all done<Icon name="chevronRight" className="h-6 w-6" /></button>
        </div>
      )}
      {doneAsk && (
        <div className="absolute inset-0 z-30 flex items-end bg-slate-900/40" onClick={() => setDoneAsk(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full rounded-t-3xl bg-white px-5 pb-8 pt-5 text-brand-navy">
            <h3 className="text-[19px] font-extrabold tracking-tight">Mark all done?</h3>
            <p className="mt-1.5 text-[14.5px] leading-snug text-slate-500">{waiting.length} booked {waiting.length === 1 ? 'consignee has' : 'consignees have'} no docket yet.</p>
            <div className="mt-5 flex gap-2.5">
              <button onClick={() => setDoneAsk(false)} className="h-14 flex-1 rounded-2xl bg-slate-100 text-[16px] font-bold text-brand-navy active:bg-slate-200">Not yet</button>
              <button onClick={() => { finishDockets(id); navigate(`/pickup/${id}/print-labels`) }} className="h-14 flex-1 rounded-2xl bg-brand-orange text-[16px] font-bold text-white active:scale-[.98]">Mark all done</button>
            </div>
          </div>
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
