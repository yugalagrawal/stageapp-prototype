import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { getPickup, startPickup } from '../data/prs'

// "Arrived at pickup" — confirm location, optional site photo, then Start Pickup.
export default function StartPickup() {
  const { id } = useParams()
  const navigate = useNavigate()
  const p = getPickup(id)
  const [photo, setPhoto] = useState(false)
  if (!p) return null

  function confirm() {
    startPickup(id)
    navigate(`/pickup/${id}/details`, { replace: true })
  }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <button onClick={() => navigate(-1)} aria-label="Back" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <h1 className="relative mt-4 text-[30px] font-extrabold leading-tight tracking-tight">You have arrived</h1>
          <p className="relative text-[15px] font-medium text-slate-500">Pickup number {p.sequence}</p>
        </div>

        <div className="relative -mt-6 space-y-4 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft">
            <p className="text-[21px] font-extrabold leading-tight tracking-tight">{p.client}</p>
            <p className="mt-2 flex items-start gap-2.5 text-[15px] leading-snug text-slate-500"><Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0 text-brand-orange" strokeWidth={2} />{p.address}</p>
            <p className="mt-2.5 flex items-center gap-2.5 text-[15px] font-semibold text-slate-700"><Icon name="clock" className="h-5 w-5 text-brand-orange" strokeWidth={2} />{p.slot}</p>
          </div>

          <div className="flex items-center gap-3.5 rounded-3xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-emerald-600 shadow-soft"><Icon name="checkCircle" className="h-7 w-7" /></span>
            <span>
              <span className="block text-[17px] font-bold text-emerald-900">You are at the pickup place</span>
              <span className="block text-[13.5px] text-emerald-800/80">Location checked · within 40 m</span>
            </span>
          </div>

          <section className="pt-3">
            <h2 className="text-[20px] font-extrabold tracking-tight">Take a photo</h2>
            <p className="mb-3 mt-0.5 text-[14px] text-slate-500">Photo of the pickup place or the parcels. You can skip this.</p>
            <button
              onClick={() => setPhoto(!photo)}
              className={`flex h-52 w-full flex-col items-center justify-center gap-3 rounded-3xl text-[17px] font-bold transition active:scale-[0.99] ${photo ? 'bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-800 ring-1 ring-emerald-300' : 'border-2 border-dashed border-orange-300 bg-orange-50/50 text-brand-orange-dark'}`}
            >
              <span className={`flex h-[72px] w-[72px] items-center justify-center rounded-full ${photo ? 'bg-white text-emerald-600' : 'bg-white text-brand-orange shadow-soft'}`}>
                <Icon name={photo ? 'checkCircle' : 'camera'} className="h-9 w-9" strokeWidth={1.8} />
              </span>
              {photo ? 'Photo taken' : 'Tap to take photo'}
              {photo && <span className="-mt-2 text-[14px] font-medium text-emerald-700">Tap to retake</span>}
            </button>
          </section>
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
        <button onClick={confirm} className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98] active:bg-brand-orange-dark">
          Start Pickup<Icon name="chevronRight" className="h-6 w-6" />
        </button>
      </div>
    </div>
  )
}
