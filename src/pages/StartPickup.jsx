import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { getPickup, startPickup } from '../data/prs'
import { estDockets, pickupBefore } from './pickupHelpers'

// "Arrived at pickup" — confirm location, optional site photo, then Start Pickup.
// Demo geotag (the real app stamps the phone's live GPS on the photo).
const GEO = { lat: '28.495412° N', lng: '77.088731° E' }

export default function StartPickup() {
  const { id } = useParams()
  const navigate = useNavigate()
  const p = getPickup(id)
  const [photo, setPhoto] = useState(false)
  const [guide, setGuide] = useState(false)
  // Placeholder for GPS: metres from the pickup point (?far previews the outside-500 m case).
  // Rule: more than 500 m away = not at the pickup place; Start stays locked until a re-check passes.
  const [distance, setDistance] = useState(() => (location.search.includes('far') ? 800 : 40))
  const atPlace = distance <= 500
  const stamp = new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
  if (!p) return null

  function confirm() {
    startPickup(id)
    navigate(`/pickup/${id}/dockets`, { replace: true })
  }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[#FBFAF8] px-5 pb-12 pt-2">
          <button onClick={() => navigate(-1)} aria-label="Back" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <h1 className="relative mt-4 text-[30px] font-extrabold leading-tight tracking-tight">You have arrived</h1>
          <p className="relative text-[15px] font-medium text-slate-500">{p.id}</p>
        </div>

        <div className="relative -mt-6 space-y-4 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[19px] font-extrabold leading-tight tracking-tight">{p.client}</p>
                <p className="mt-0.5 text-[14px] font-semibold text-brand-orange-dark">{p.consignor.name}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <a href={`https://maps.google.com/?q=${encodeURIComponent(p.address + ', ' + p.city)}`} target="_blank" rel="noreferrer" aria-label="Location" className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-navy/10 text-brand-navy transition active:scale-95"><Icon name="pin" className="h-5 w-5" strokeWidth={2.2} /></a>
                <a href={`tel:${p.consignor.phone}`} aria-label={`Call ${p.consignor.name}`} className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-navy/10 text-brand-navy transition active:scale-95"><Icon name="phone" className="h-5 w-5" strokeWidth={2.2} /></a>
              </div>
            </div>
            <p className="mt-1.5 text-[14px] leading-snug text-slate-500">{p.address}</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[['clock', pickupBefore(p.slot)], ['box', p.estWeightKg ? `~${p.estWeightKg} kg` : '—'], ['list', `~${estDockets(p)} ${estDockets(p) === 1 ? 'docket' : 'dockets'}`]].map(([icon, value]) => (
                <div key={icon} className="flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-50 px-2 ring-1 ring-slate-200">
                  <Icon name={icon} className="h-4 w-4 shrink-0 text-brand-navy/60" strokeWidth={2} />
                  <span className="text-[13.5px] font-extrabold tracking-tight">{value}</span>
                </div>
              ))}
            </div>
          </div>

          <section>
            <h2 className="text-[20px] font-extrabold tracking-tight">Take a photo <span className="text-[13px] font-bold text-rose-600">Required</span></h2>
            <p className="mb-3 mt-0.5 text-[14px] text-slate-500">Photo of the vehicle at the pickup place. Required to start.</p>
            <button
              onClick={() => setGuide(true)}
              className={`flex h-44 w-full flex-col items-center justify-center gap-3 rounded-3xl text-[17px] font-bold transition active:scale-[0.99] ${photo ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300' : 'border-2 border-dashed border-orange-300 bg-orange-50/50 text-brand-orange-dark'}`}
            >
              <span className={`flex h-[72px] w-[72px] items-center justify-center rounded-full ${photo ? 'bg-white text-emerald-600' : 'bg-white text-brand-orange shadow-soft'}`}>
                <Icon name={photo ? 'checkCircle' : 'camera'} className="h-9 w-9" strokeWidth={1.8} />
              </span>
              {photo ? 'Photo taken' : 'Tap to take photo'}
              {photo && <span className="-mt-2 text-center text-[13px] font-medium leading-snug text-emerald-700">{GEO.lat} · {GEO.lng}<br />Tap to retake</span>}
            </button>
          </section>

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
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
        <button onClick={confirm} disabled={!photo || !atPlace} className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,0.6)] transition disabled:bg-slate-300 disabled:shadow-none disabled:active:scale-100 active:scale-[.98] active:bg-brand-orange-dark">
          Start Pickup<Icon name="chevronRight" className="h-6 w-6" />
        </button>
        <button onClick={() => navigate(`/pickup/${id}/exception`)} className="mt-1 flex h-9 w-full items-center justify-center gap-1.5 text-[12.5px] font-bold text-rose-600 active:opacity-60"><Icon name="alert" className="h-3.5 w-3.5" strokeWidth={2.2} />Can't pick up? Mark exception</button>
      </div>
      {guide && (
        <div className="absolute inset-0 z-30 flex flex-col bg-[#0F172A] px-5 pb-8 pt-[62px] text-white">
          <div className="flex items-center justify-between">
            <h3 className="text-[20px] font-extrabold tracking-tight">Take one photo like this</h3>
            <button onClick={() => setGuide(false)} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 active:bg-white/20"><Icon name="x" className="h-5 w-5" strokeWidth={2.4} /></button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="w-[54%] shrink-0 overflow-hidden rounded-2xl bg-[#F6F3EE] ring-1 ring-white/10">
              <svg viewBox="0 0 320 180" className="block h-full w-full">
                <rect width="320" height="130" fill="#E9F0F5" />
                <rect y="26" width="320" height="104" fill="#DAD4C7" />
                <rect y="20" width="320" height="10" fill="#B9B2A2" />
                <rect x="110" y="6" width="100" height="20" rx="3" fill="#F97316" /><text x="160" y="20" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">PICKUP SITE</text>
                <g fill="#C3E0F0"><rect x="22" y="36" width="22" height="10" rx="1.5" /><rect x="54" y="36" width="22" height="10" rx="1.5" /><rect x="244" y="36" width="22" height="10" rx="1.5" /><rect x="276" y="36" width="22" height="10" rx="1.5" /></g>
                <g><rect x="10" y="62" width="40" height="66" fill="#B9B2A2" /><path d="M10 72h40M10 82h40M10 92h40M10 102h40M10 112h40" stroke="#A59E8D" strokeWidth="1.5" /></g>
                <rect x="212" y="62" width="40" height="66" fill="#B9B2A2" /><path d="M212 72h40M212 82h40M212 92h40" stroke="#A59E8D" strokeWidth="1.5" />
                <rect y="128" width="320" height="52" fill="#DDD7CB" />
                <ellipse cx="130" cy="152" rx="92" ry="7" fill="#000" opacity=".1" />
                <rect x="58" y="16" width="144" height="104" rx="6" fill="#274872" />
                <rect x="65" y="23" width="62" height="90" rx="3" fill="#2F5688" /><rect x="133" y="23" width="62" height="90" rx="3" fill="#2F5688" />
                <rect x="124" y="58" width="3" height="16" rx="1.5" fill="#CBD5E1" /><rect x="133" y="58" width="3" height="16" rx="1.5" fill="#CBD5E1" />
                <rect x="62" y="98" width="10" height="16" rx="2.5" fill="#EF4444" /><rect x="188" y="98" width="10" height="16" rx="2.5" fill="#EF4444" />
                <rect x="50" y="120" width="160" height="16" rx="3" fill="#12243D" />
                <rect x="68" y="134" width="16" height="24" rx="3" fill="#1F2937" /><rect x="176" y="134" width="16" height="24" rx="3" fill="#1F2937" />
                <rect x="95" y="119" width="70" height="18" rx="3" fill="#fff" stroke="#10B981" strokeWidth="2" />
                <text x="130" y="132" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1E3A5F">HR 55 AB 1234</text>
                <rect x="89" y="113" width="82" height="30" rx="6" fill="none" stroke="#10B981" strokeWidth="2" strokeDasharray="5 3" />
                <rect x="226" y="96" width="50" height="40" rx="3" fill="#C99A5B" /><path d="M251 96v40" stroke="#A97B3F" strokeWidth="3" /><rect x="236" y="112" width="12" height="9" rx="1.5" fill="#fff" />
                <rect x="236" y="62" width="42" height="34" rx="3" fill="#D9AE72" /><path d="M257 62v34" stroke="#B88747" strokeWidth="3" />
                <rect x="284" y="112" width="24" height="24" rx="3" fill="#C99A5B" />
                <g fill="none" stroke="#F97316" strokeWidth="4" strokeLinecap="round">
                  <path d="M14 34V14h20M306 34V14h-20M14 148v20h20M306 148v20h-20" />
                </g>
              </svg>
            </div>
            <ul className="space-y-2 text-[13px] font-semibold leading-snug">
              {['Number plate visible', 'Full vehicle in frame', 'Parcels or site in view'].map((t) => (
                <li key={t} className="flex items-center gap-2 whitespace-nowrap"><Icon name="checkCircle" className="h-4 w-4 shrink-0 text-emerald-400" />{t}</li>
              ))}
            </ul>
          </div>
          <div className="relative mt-4 flex flex-1 flex-col justify-end overflow-hidden rounded-3xl bg-gradient-to-b from-slate-700 to-slate-800 ring-1 ring-white/10">
            {['left-3 top-3 border-l-4 border-t-4 rounded-tl-xl', 'right-3 top-3 border-r-4 border-t-4 rounded-tr-xl'].map((c) => <span key={c} className={`absolute h-8 w-8 border-brand-orange ${c}`} />)}
            <p className="absolute inset-x-0 top-1/3 text-center text-[13.5px] text-white/40">Camera view</p>
            <div className="m-2.5 rounded-2xl bg-black/55 px-3 py-2.5 text-[12px] leading-snug backdrop-blur-sm">
              <p className="flex items-center gap-1.5 font-bold"><Icon name="pin" className="h-3.5 w-3.5 shrink-0 text-brand-orange" strokeWidth={2.4} />{p.address}</p>
              <p className="mt-1 font-semibold text-white/85">Lat {GEO.lat} · Long {GEO.lng}</p>
              <p className="text-white/60">{stamp} · Accuracy 8 m</p>
            </div>
          </div>
          <button onClick={() => { setPhoto(true); setGuide(false) }} aria-label="Capture photo" className="mx-auto mt-5 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-white/20 p-1.5 active:scale-95"><span className="h-full w-full rounded-full bg-white" /></button>
        </div>
      )}
    </div>
  )
}
