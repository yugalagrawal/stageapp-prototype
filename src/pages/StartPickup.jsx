import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { getPickup, startPickup } from '../data/prs'
import { estDockets, pickupBefore } from './pickupHelpers'

// "Arrived at pickup" — confirm location, optional site photo, then Start Pickup.
export default function StartPickup() {
  const { id } = useParams()
  const navigate = useNavigate()
  const p = getPickup(id)
  const [photo, setPhoto] = useState(false)
  // Placeholder for GPS: metres from the pickup point (?far previews the outside-500 m case).
  // Rule: more than 500 m away = not at the pickup place; Start stays locked until a re-check passes.
  const [distance, setDistance] = useState(() => (location.search.includes('far') ? 800 : 40))
  const atPlace = distance <= 500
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
          <p className="relative text-[15px] font-medium text-slate-500">{p.id}</p>
        </div>

        <div className="relative -mt-6 space-y-4 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[22px] font-extrabold leading-tight tracking-tight">{p.consignor.name}</p>
                <p className="mt-0.5 text-[14px] font-semibold text-brand-orange-dark">{p.client}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <a href={`https://maps.google.com/?q=${encodeURIComponent(p.address + ', ' + p.city)}`} target="_blank" rel="noreferrer" aria-label="Location" className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-50 text-brand-orange-dark ring-1 ring-orange-100 transition active:scale-95"><Icon name="pin" className="h-5 w-5" strokeWidth={2} /></a>
                <a href={`tel:${p.consignor.phone}`} aria-label={`Call ${p.consignor.name}`} className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-50 text-brand-orange-dark ring-1 ring-orange-100 transition active:scale-95"><Icon name="phone" className="h-5 w-5" strokeWidth={2} /></a>
              </div>
            </div>
            <p className="mt-1.5 text-[14px] leading-snug text-slate-500">{p.address}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[['clock', pickupBefore(p.slot)], ['box', p.estWeightKg ? `~${p.estWeightKg} kg` : '—'], ['list', `~${estDockets(p)} ${estDockets(p) === 1 ? 'docket' : 'dockets'}`]].map(([icon, value]) => (
                <div key={icon} className="flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-orange-50/70 px-2 ring-1 ring-orange-100">
                  <Icon name={icon} className="h-4 w-4 shrink-0 text-brand-orange" strokeWidth={2} />
                  <span className="text-[13.5px] font-extrabold tracking-tight">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {atPlace ? (
            <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 px-4 py-3 ring-1 ring-emerald-200">
              <Icon name="checkCircle" className="h-6 w-6 shrink-0 text-emerald-600" />
              <span className="text-[15px] font-bold text-emerald-900">At pickup place</span>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-rose-300">
              <Icon name="alert" className="h-6 w-6 shrink-0 text-rose-500" strokeWidth={2} />
              <span className="flex-1 text-[15px] font-bold text-rose-600">Not at pickup place</span>
              <button onClick={() => setDistance(40)} className="rounded-full bg-white px-3.5 py-1.5 text-[13.5px] font-bold text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50">Try again</button>
            </div>
          )}

          <button onClick={() => navigate(`/pickup/${id}/exception`)} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-red-600 text-[14.5px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(220,38,38,.55)] transition active:scale-[.98] active:bg-red-700"><Icon name="alert" className="h-4 w-4" strokeWidth={2} />Mark Failed Pickup (Exception)</button>

          <section className="pt-1">
            <h2 className="text-[20px] font-extrabold tracking-tight">Take a photo <span className="text-[13px] font-bold text-rose-600">Required</span></h2>
            <p className="mb-3 mt-0.5 text-[14px] text-slate-500">Photo of the pickup place or the parcels. Required to start.</p>
            <button
              onClick={() => setPhoto(!photo)}
              className={`flex h-44 w-full flex-col items-center justify-center gap-3 rounded-3xl text-[17px] font-bold transition active:scale-[0.99] ${photo ? 'bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-800 ring-1 ring-emerald-300' : 'border-2 border-dashed border-orange-300 bg-orange-50/50 text-brand-orange-dark'}`}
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
        <button onClick={confirm} disabled={!photo || !atPlace} className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition disabled:bg-slate-300 disabled:shadow-none disabled:active:scale-100 active:scale-[.98] active:bg-brand-orange-dark">
          Start Pickup<Icon name="chevronRight" className="h-6 w-6" />
        </button>
      </div>
    </div>
  )
}
