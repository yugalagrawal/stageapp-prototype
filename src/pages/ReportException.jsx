import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { getPickup, getPickups, reportException, isPickupDone, isClosedOut, EXCEPTION_TYPE, reasonsFor, reattemptDays } from '../data/prs'

// Pickup could not happen. Driver says WHY, then WHAT NEXT (Reattempt or Cancel, the reason suggests one),
// then adds only the proof that reason needs. The list differs by where the driver is:
//   at the pickup place (opened from the Arrived screen)  vs  still on the way (opened from a pickup card, ?early).
const OUTCOMES = [
  { type: EXCEPTION_TYPE.REATTEMPT, label: 'Reattempt', icon: 'history' },
  { type: EXCEPTION_TYPE.CANCELLED, label: 'Cancel pickup', icon: 'x' },
]
const TITLE = { [EXCEPTION_TYPE.REATTEMPT]: 'Reattempt requested', [EXCEPTION_TYPE.CANCELLED]: 'Cancel pickup request created' }
const NEXT = {
  [EXCEPTION_TYPE.REATTEMPT]: ['This pickup is paused', 'Ops reschedules it for the time you picked', 'You move on to the next stop'],
  [EXCEPTION_TYPE.CANCELLED]: ['Your cancel request is sent to Ops', 'Ops cancels the pickup from the web console', 'You move on to the next stop'],
}
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
const chip = (on) => `rounded-full px-4 py-2.5 text-[14.5px] font-bold transition active:scale-95 ${on ? 'bg-brand-orange text-white' : 'bg-orange-50 text-brand-orange-dark ring-1 ring-orange-100'}`

function Section({ title, required, children }) {
  return (
    <section>
      <h2 className="text-[18px] font-extrabold tracking-tight">{title}{required && <span className="ml-2 text-[12.5px] font-bold text-rose-600">Required</span>}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

export default function ReportException() {
  const { id } = useParams()
  const navigate = useNavigate()
  const atSite = !useSearchParams()[0].has('early')
  const pickup = getPickup(id)
  const [reasonId, setReasonId] = useState('')
  const [outcome, setOutcome] = useState('')
  const [photo, setPhoto] = useState(false)
  const [called, setCalled] = useState(false)
  const [when, setWhen] = useState('')
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  const [listEnd, setListEnd] = useState(false) // reason list scrolled to its end: hides the fade
  const [thumb, setThumb] = useState({ t: 0, h: 1 }) // slim scroll indicator along the list edge
  const nextRef = useRef(null)
  const listRef = useRef(null)
  const scrolledRef = useRef(false)
  // First time a reason is picked, bring "What should happen now?" into view.
  useEffect(() => {
    if (reasonId && !scrolledRef.current) {
      scrolledRef.current = true
      setTimeout(() => nextRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
    }
  }, [reasonId])
  function measureList(el) {
    setListEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 4)
    setThumb({ t: el.scrollTop / el.scrollHeight, h: Math.min(1, el.clientHeight / el.scrollHeight) })
  }
  useEffect(() => { if (listRef.current) measureList(listRef.current) }, [pickup, atSite])
  if (!pickup) return null

  const reasons = reasonsFor(atSite)
  const reason = reasons.find((r) => r.id === reasonId)
  const needCall = !!reason?.call
  const needPhoto = !!reason?.photo && atSite
  const needNote = !!reason?.note
  const isReattempt = outcome === EXCEPTION_TYPE.REATTEMPT
  const ready = !!reason && !!outcome && (!needCall || called) && (!needPhoto || photo) && (!needNote || note.trim().length > 2) && (!isReattempt || !!when)
  const nextStop = getPickups().find((p) => p.id !== id && !isPickupDone(p) && !isClosedOut(p))

  function pickReason(r) {
    setReasonId(r.id)
    setOutcome(r.suggest || '')
    setWhen('')
  }
  function submit() {
    reportException(id, { type: outcome, reason: reasonId, note: note.trim(), photo: needPhoto && photo, called: needCall && called, when: isReattempt ? when : null })
    setSent(true)
  }

  if (sent) {
    return (
      <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
        <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8 pt-10">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_16px_32px_-10px_rgba(16,185,129,.7)]"><Icon name="check" className="h-10 w-10" strokeWidth={3} /></span>
            <h1 className="mt-5 text-[26px] font-extrabold tracking-tight">{TITLE[outcome]}</h1>
            <p className="mt-1 text-[15px] text-slate-500">{pickup.client} · {pickup.id}</p>
          </div>
          <div className={`${CARD} mt-7 p-4`}>
            <p className="text-[13px] font-extrabold uppercase tracking-[0.12em] text-slate-500">What happens next</p>
            <ul className="mt-3 space-y-2.5">
              {NEXT[outcome].map((t) => <li key={t} className="flex items-start gap-2.5 text-[15.5px] font-semibold leading-snug"><Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />{t}</li>)}
            </ul>
          </div>
          {nextStop && (
            <div className={`${CARD} mt-3 p-4`}>
              <p className="text-[13px] font-extrabold uppercase tracking-[0.12em] text-slate-500">Next stop</p>
              <p className="mt-1.5 text-[18px] font-extrabold tracking-tight">{nextStop.client}</p>
              <p className="text-[13.5px] text-slate-500">Stop {nextStop.sequence} · {nextStop.slot}</p>
            </div>
          )}
          <button onClick={() => navigate(nextStop ? `/pickup/${nextStop.id}` : '/home')} className="mt-6 flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,0.6)] transition active:scale-[.98] active:bg-brand-orange-dark">
            {nextStop ? 'Go to next stop' : 'Back to home'}<Icon name="chevronRight" className="h-6 w-6" />
          </button>
          <button onClick={() => navigate('/exceptions')} className="mt-2 flex h-12 w-full items-center justify-center text-[15px] font-bold text-slate-500 active:opacity-60">See all exceptions</button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[#FBFAF8] px-5 pb-12 pt-2">
          <button onClick={() => navigate(-1)} aria-label="Back" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <h1 className="relative mt-4 text-[30px] font-extrabold leading-tight tracking-tight">Pickup Failed</h1>
          <div className="relative mt-1 flex items-center gap-2.5">
            <p className="min-w-0 truncate text-[15px] font-medium text-slate-500">{pickup.client} · {pickup.id}</p>
            <span className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold ${atSite ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${atSite ? 'bg-emerald-500' : 'bg-slate-400'}`} />{atSite ? 'At pickup place' : 'On the way'}
            </span>
          </div>
        </div>

        <div className="relative -mt-6 space-y-7 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          <Section title="What went wrong?" required>
            <div className="relative">
            <div ref={listRef} onScroll={(e) => measureList(e.target)} className="max-h-[284px] space-y-2 overflow-y-auto overscroll-contain pb-3 pr-3.5">
              {reasons.map((r) => {
                const on = reasonId === r.id
                return (
                  <button key={r.id} onClick={() => pickReason(r)} className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left transition active:scale-[.99] ${on ? 'border-brand-orange bg-orange-50 ring-1 ring-brand-orange/40' : 'border-slate-200/80 bg-white shadow-soft'}`}>
                    <span className="w-7 shrink-0 text-center text-[21px] leading-none">{r.emoji}</span>
                    <span className="min-w-0 flex-1 text-[15.5px] font-bold leading-snug">{r.label}</span>
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${on ? 'border-brand-orange bg-brand-orange text-white' : 'border-slate-300'}`}>{on && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3.4} />}</span>
                  </button>
                )
              })}
            </div>
            {reasons.length > 4 && thumb.h < 1 && (
              <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 top-0 w-1 rounded-full bg-slate-200">
                <div className="absolute inset-x-0 rounded-full bg-slate-400" style={{ top: `${thumb.t * 100}%`, height: `${thumb.h * 100}%` }} />
              </div>
            )}
            {!listEnd && reasons.length > 4 && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-12 rounded-b-2xl bg-gradient-to-t from-white via-white/70 to-transparent" />}
            </div>
          </Section>

          {reason && (
            <div ref={nextRef} className="scroll-mt-4">
            <Section title="What should happen now?" required>
              <div className="grid grid-cols-2 gap-2.5">
                {OUTCOMES.map((o) => {
                  const on = outcome === o.type
                  return (
                    <button key={o.type} onClick={() => setOutcome(o.type)} className={`relative flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left transition active:scale-[.98] ${on ? 'border-brand-orange bg-orange-50 ring-1 ring-brand-orange/40' : 'border-slate-200/80 bg-white shadow-soft'}`}>
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${on ? 'bg-brand-orange text-white' : 'bg-orange-50 text-brand-orange'}`}><Icon name={o.icon} className="h-[18px] w-[18px]" strokeWidth={2.4} /></span>
                      <span className="text-[16px] font-extrabold leading-tight tracking-tight">{o.label}</span>
                      {reason.suggest === o.type && <span className="absolute right-2.5 top-2.5 rounded-full bg-white px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wide text-brand-orange-dark ring-1 ring-orange-200">Suggested</span>}
                    </button>
                  )
                })}
              </div>
              {isReattempt && (
                <div className="mt-4">
                  <p className="text-[15px] font-bold">Come back when? <span className="ml-1 text-[12.5px] font-bold text-rose-600">Required</span></p>
                  <div className="mt-2 flex flex-wrap gap-2">{reattemptDays().map((d) => <button key={d.value} onClick={() => setWhen(d.value)} className={chip(when === d.value)}>{d.label}</button>)}</div>
                </div>
              )}
            </Section>
            </div>
          )}

          {reason && outcome && (
            <Section title="Details">
              <div className="space-y-3">
                {needCall && (
                  <div className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 ${called ? 'bg-emerald-50 ring-1 ring-emerald-300' : 'border border-slate-200/80 bg-white'}`}>
                    <button onClick={() => setCalled(!called)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${called ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300'}`}>{called && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3.4} />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15.5px] font-bold leading-tight">I called {pickup.consignor.name}</span>
                        <span className="block text-[12.5px] text-slate-500">Required for this reason</span>
                      </span>
                    </button>
                    <a href={`tel:${pickup.consignor.phone}`} aria-label={`Call ${pickup.consignor.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0F172A]/10 text-[#0F172A] active:bg-orange-100"><Icon name="phone" className="h-5 w-5" strokeWidth={2.2} /></a>
                  </div>
                )}
                {needPhoto && (
                  <button onClick={() => setPhoto(!photo)} className={`flex h-28 w-full flex-col items-center justify-center gap-1.5 rounded-2xl text-[15.5px] font-bold transition active:scale-[0.99] ${photo ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300' : 'border-2 border-dashed border-orange-300 bg-orange-50/50 text-brand-orange-dark'}`}>
                    <Icon name={photo ? 'checkCircle' : 'camera'} className="h-8 w-8" strokeWidth={1.8} />
                    {photo ? 'Photo taken · tap to retake' : 'Take a photo of the place or parcels'}
                    {!photo && <span className="-mt-1 text-[12px] font-bold text-rose-600">Required</span>}
                  </button>
                )}
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  placeholder={needNote ? (reason.notePlaceholder || 'Tell us what happened (required)') : isReattempt ? 'Add a note, e.g. come around 2 PM (optional)' : 'Add a note (optional)'}
                  className="w-full resize-none rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 text-[16px] shadow-soft placeholder:text-slate-400 focus:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/20"
                />
              </div>
            </Section>
          )}

          <button onClick={submit} disabled={!ready} className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,0.6)] transition disabled:bg-slate-300 disabled:shadow-none disabled:active:scale-100 active:scale-[.98] active:bg-brand-orange-dark">
            {outcome === EXCEPTION_TYPE.CANCELLED ? 'Request cancellation' : outcome === EXCEPTION_TYPE.REATTEMPT ? 'Request reattempt' : 'Submit'}<Icon name="chevronRight" className="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>
  )
}
