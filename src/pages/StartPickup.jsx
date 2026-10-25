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
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto pb-6">
        <div className="px-3 pt-2">
          <button onClick={() => navigate(-1)} aria-label="Back" className="flex h-12 items-center gap-1 rounded-full pr-4 text-[17px] font-medium text-brand-orange active:opacity-60">
            <Icon name="chevronLeft" className="h-7 w-7" />Back
          </button>
        </div>
        <h1 className="px-5 pt-1 text-[34px] font-bold leading-tight tracking-tight text-slate-900">You have arrived</h1>
        <p className="mt-1 px-5 text-[17px] text-slate-500">Pickup number {p.sequence}</p>

        {/* Where */}
        <div className="mx-5 mt-5 rounded-3xl bg-white p-5 shadow-card">
          <p className="text-[22px] font-bold leading-tight tracking-tight text-slate-900">{p.client}</p>
          <p className="mt-2 flex items-start gap-2 text-[16px] leading-snug text-slate-500">
            <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0" />{p.address}
          </p>
          <p className="mt-3 flex items-center gap-2 text-[16px] font-medium text-slate-700">
            <Icon name="clock" className="h-5 w-5 text-slate-400" />{p.slot}
          </p>
        </div>

        {/* Location check */}
        <div className="mx-5 mt-4 flex items-center gap-4 rounded-3xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><Icon name="checkCircle" className="h-7 w-7" /></span>
          <span>
            <span className="block text-[18px] font-semibold text-emerald-900">You are at the pickup place</span>
            <span className="block text-[15px] text-emerald-800/80">Location checked · within 40 m</span>
          </span>
        </div>

        {/* Photo */}
        <div className="mx-5 mt-6">
          <h2 className="text-[22px] font-bold tracking-tight text-slate-900">Take a photo</h2>
          <p className="mb-3 mt-0.5 text-[15px] text-slate-500">Photo of the pickup place or the parcels. You can skip this.</p>
          <button
            onClick={() => setPhoto(!photo)}
            className={`flex h-56 w-full flex-col items-center justify-center gap-3 rounded-3xl text-[18px] font-semibold active:scale-[0.99] ${photo ? 'bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-800 ring-1 ring-emerald-300' : 'border-2 border-dashed border-slate-300 bg-white text-slate-700'}`}
          >
            <span className={`flex h-20 w-20 items-center justify-center rounded-full ${photo ? 'bg-white text-emerald-600' : 'bg-brand-orange/10 text-brand-orange'}`}>
              <Icon name={photo ? 'checkCircle' : 'camera'} className="h-10 w-10" />
            </span>
            {photo ? 'Photo taken' : 'Tap to take photo'}
            {photo && <span className="-mt-2 text-[15px] font-medium text-emerald-700">Tap to retake</span>}
          </button>
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
        <button onClick={confirm} className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] active:bg-brand-orange-dark">
          Start Pickup<Icon name="chevronRight" className="h-6 w-6" />
        </button>
      </div>
    </div>
  )
}
