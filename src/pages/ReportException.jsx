import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { getPickup, reportException, EXCEPTION_TYPE } from '../data/prs'

// What went wrong at a stop — plain reasons, one tap, a short note. Same look as the other driver screens.
const REASONS = [
  { type: EXCEPTION_TYPE.FAILED, label: 'Failed', hint: 'Could not pick up', icon: 'alert' },
  { type: EXCEPTION_TYPE.DELAYED, label: 'Delayed', hint: 'Running late', icon: 'clock' },
  { type: EXCEPTION_TYPE.REATTEMPT, label: 'Reattempt', hint: 'Come back later', icon: 'history' },
  { type: EXCEPTION_TYPE.OTHER, label: 'Other', hint: 'Something else', icon: 'chat' },
]
const QUICK = ['Place was closed', 'Contact not answering', 'Parcels not ready', 'Vehicle problem']

export default function ReportException() {
  const { id } = useParams()
  const navigate = useNavigate()
  const pickup = getPickup(id)
  const [type, setType] = useState(EXCEPTION_TYPE.FAILED)
  const [note, setNote] = useState('')
  if (!pickup) return null

  function submit() {
    reportException(id, { type, note: note.trim() })
    navigate(`/pickup/${id}`)
  }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <button onClick={() => navigate(-1)} aria-label="Back" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <h1 className="relative mt-4 text-[30px] font-extrabold leading-tight tracking-tight">What happened?</h1>
          <p className="relative text-[15px] font-medium text-slate-500">{pickup.id} · {pickup.client}</p>
        </div>

        <div className="relative -mt-6 rounded-t-[32px] bg-white">
        <div className="flex justify-center px-5 pt-6">
          <span className="flex items-center gap-2 rounded-full bg-brand-navy px-6 py-3 text-[18px] font-extrabold text-white shadow-[0_12px_28px_-10px_rgba(15,27,61,.6)]"><Icon name="clock" className="h-5 w-5" strokeWidth={2.2} />Coming Soon</span>
        </div>
        <div aria-hidden="true" className="pointer-events-none select-none space-y-5 px-5 pb-8 pt-5 opacity-40">
          <div className="grid grid-cols-2 gap-3">
            {REASONS.map((r) => {
              const on = type === r.type
              return (
                <button key={r.type} onClick={() => setType(r.type)} className={`rounded-3xl border p-4 text-left transition active:scale-[.98] ${on ? 'border-brand-orange bg-orange-50 ring-1 ring-brand-orange/40' : 'border-slate-200/80 bg-white shadow-soft'}`}>
                  <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${on ? 'bg-brand-orange text-white' : 'bg-orange-50 text-brand-orange'}`}><Icon name={r.icon} className="h-5 w-5" strokeWidth={2} /></span>
                  <span className="mt-3 block text-[17px] font-extrabold leading-tight tracking-tight">{r.label}</span>
                  <span className="mt-0.5 block text-[13px] text-slate-500">{r.hint}</span>
                </button>
              )
            })}
          </div>

          <section>
            <h2 className="text-[18px] font-extrabold tracking-tight">Add a short note <span className="text-[13px] font-bold text-rose-600">Required</span></h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button key={q} onClick={() => setNote(q)} className={`rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition active:scale-95 ${note === q ? 'bg-brand-orange text-white' : 'bg-orange-50 text-brand-orange-dark ring-1 ring-orange-100'}`}>{q}</button>
              ))}
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder="Or write it here"
              className="mt-3 w-full resize-none rounded-3xl border border-slate-200/80 bg-white px-4 py-3.5 text-[16px] shadow-soft placeholder:text-slate-400 focus:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/20"
            />
          </section>
        </div>
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
        <button onClick={submit} disabled className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition disabled:bg-slate-300 disabled:shadow-none disabled:active:scale-100 active:scale-[.98] active:bg-brand-orange-dark">
          Submit<Icon name="chevronRight" className="h-6 w-6" />
        </button>
      </div>
    </div>
  )
}
