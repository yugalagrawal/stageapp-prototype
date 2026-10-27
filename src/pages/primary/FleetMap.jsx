import { useState } from 'react'
import Icon from '../../components/Icon'
import { getTracking } from './vehiclesMock'

// Stylised map (no map provider yet). A vehicle shows where it is: live GPS if we have it,
// otherwise where its driver last did something in the app.

export function MapArt() {
  return (
    <svg viewBox="0 0 400 260" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <rect width="400" height="260" fill="#F6F1EA" />
      <rect x="250" y="150" width="110" height="70" rx="14" fill="#E2EBDC" />
      <rect x="30" y="170" width="80" height="60" rx="14" fill="#E2EBDC" />
      <rect x="300" y="20" width="70" height="44" rx="12" fill="#E2EBDC" />
      <g stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M0 60H400M0 130H400M0 200H400M70 0V260M150 0V260M240 0V260M330 0V260" />
      </g>
      <g stroke="#E9E1D6" strokeWidth="1" fill="none">
        <path d="M0 95H400M0 165H400M110 0V260M195 0V260M285 0V260" />
      </g>
      <path d="M-10 230C90 190 150 150 230 120S350 60 410 30" stroke="#FBD9C4" strokeWidth="12" strokeLinecap="round" fill="none" />
      <path d="M-10 230C90 190 150 150 230 120S350 60 410 30" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="8 8" strokeLinecap="round" fill="none" />
    </svg>
  )
}

function Pin({ p, size = 'h-9 w-9', on = false, onClick }) {
  const live = p.t.source === 'gps'
  const Tag = onClick ? 'button' : 'span'
  return (
    <Tag onClick={onClick} aria-label={onClick ? `${p.plate} on map` : undefined} className="absolute -ml-[18px] -mt-[18px] transition-transform active:scale-90" style={{ left: `${p.t.x}%`, top: `${p.t.y}%`, zIndex: on ? 20 : 10 }}>
      {live && <span className="absolute inset-0 animate-ping rounded-full bg-brand-orange opacity-30" />}
      <span className={`relative flex ${size} items-center justify-center rounded-full ring-[3px] ring-white shadow-[0_6px_14px_-4px_rgba(15,27,61,.5)] ${live ? 'bg-brand-orange' : 'bg-slate-500'} ${on ? 'scale-125 outline outline-[5px] outline-brand-orange/35' : ''}`}>
        <Icon name="truck" className="h-[18px] w-[18px] text-white" strokeWidth={2} />
      </span>
    </Tag>
  )
}

const withTracking = (vehicles) => vehicles.map((v) => ({ ...v, t: getTracking(v.plate) }))

// Home card: a small preview of the map. Tap anywhere to open the full map.
export function FleetMapPreview({ vehicles, onOpen }) {
  const pins = withTracking(vehicles)
  return (
    <button onClick={onOpen} aria-label="Open fleet map" className="relative block h-[210px] w-full overflow-hidden rounded-3xl border border-slate-200/80 text-left shadow-soft transition active:scale-[0.99]">
      <MapArt />
      {pins.map((p) => <Pin key={p.plate} p={p} size="h-7 w-7" />)}
      <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[13px] font-bold text-brand-navy shadow-[0_8px_20px_-8px_rgba(15,27,61,.5)]">
        Open map <Icon name="chevronRight" className="h-4 w-4 text-brand-orange" strokeWidth={2.4} />
      </span>
    </button>
  )
}

// Full-screen map with every vehicle; search by vehicle number (or driver) to find one,
// tap a pin for where it is and how we know.
export function FleetMapFull({ vehicles, onBack }) {
  const [sel, setSel] = useState(null)
  const [q, setQ] = useState('')
  const pins = withTracking(vehicles)
  const picked = pins.find((p) => p.plate === sel)
  const live = pins.filter((p) => p.t.source === 'gps').length
  const norm = (x) => x.toLowerCase().replace(/\s+/g, '')
  const query = norm(q)
  const matches = query ? pins.filter((p) => norm(p.plate).includes(query) || norm(p.driver?.name || '').includes(query)) : []
  const searching = query && !picked // results list only until one is chosen

  function choose(p) {
    setSel(p.plate)
    setQ(p.plate)
  }
  function clear() {
    setQ('')
    setSel(null)
  }

  return (
    <div className="relative flex-1 overflow-hidden" onClick={() => setSel(null)}>
      <MapArt />
      {pins.map((p) => (
        <span key={p.plate} className={(picked ? picked.plate !== p.plate : query && !matches.some((m) => m.plate === p.plate)) ? 'opacity-30' : ''}>
          <Pin p={p} on={sel === p.plate} onClick={(e) => { e.stopPropagation(); setSel(sel === p.plate ? null : p.plate); setQ(sel === p.plate ? '' : p.plate) }} />
        </span>
      ))}

      {/* top bar: back + search */}
      <div className="absolute inset-x-4 top-[62px] z-40" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2.5">
          <button onClick={onBack} aria-label="Back" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <label className="flex h-11 flex-1 items-center gap-2.5 rounded-full bg-white px-4 shadow-soft ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-orange">
            <Icon name="search" className="h-[18px] w-[18px] shrink-0 text-slate-400" strokeWidth={2} />
            <input value={q} onChange={(e) => { setQ(e.target.value); setSel(null) }} placeholder="Search vehicle number" autoCapitalize="characters" className="min-w-0 flex-1 bg-transparent text-[15px] font-medium text-brand-navy outline-none placeholder:font-normal placeholder:text-slate-400" />
            {q && <button type="button" onClick={clear} aria-label="Clear search" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Icon name="x" className="h-3.5 w-3.5" strokeWidth={2.4} /></button>}
          </label>
        </div>

        {searching && (
          <div className="mt-2 overflow-hidden rounded-2xl bg-white shadow-[0_16px_36px_-12px_rgba(15,27,61,.45)] ring-1 ring-slate-100">
            {matches.length === 0 && <p className="px-4 py-4 text-center text-[13.5px] text-slate-500">No vehicle found</p>}
            {matches.slice(0, 5).map((p) => (
              <button key={p.plate} onClick={() => choose(p)} className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-0 active:bg-orange-50">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${p.t.source === 'gps' ? 'bg-brand-orange' : 'bg-slate-500'}`}><Icon name="truck" className="h-[18px] w-[18px]" strokeWidth={2} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold leading-tight">{p.plate}</span>
                  <span className="block truncate text-[12.5px] text-slate-500">{p.driver ? p.driver.name : 'No driver'} · {p.type}</span>
                </span>
                <Icon name="chevronRight" className="h-4 w-4 text-slate-300" />
              </button>
            ))}
          </div>
        )}
      </div>

      {!searching && (
        <div className="absolute right-4 top-[122px] flex flex-col gap-1.5 rounded-2xl bg-white/95 px-3 py-2.5 text-[12px] font-semibold text-slate-600 shadow-soft">
          <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-brand-orange" />Live location · {live}</span>
          <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-slate-500" />Last activity · {pins.length - live}</span>
        </div>
      )}

      <div className="absolute inset-x-4 bottom-6 z-30" onClick={(e) => e.stopPropagation()}>
        {picked ? (
          <div className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-[0_16px_36px_-12px_rgba(15,27,61,.5)]">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white ${picked.t.source === 'gps' ? 'bg-brand-orange' : 'bg-slate-500'}`}><Icon name="truck" className="h-6 w-6" strokeWidth={2} /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[16px] font-bold leading-tight">{picked.plate}</span>
              <span className="mt-0.5 block truncate text-[13px] text-slate-500">{picked.driver ? picked.driver.name : 'No driver'} · {picked.t.place}</span>
              <span className={`mt-0.5 block text-[12.5px] font-semibold ${picked.t.source === 'gps' ? 'text-brand-orange-dark' : 'text-slate-500'}`}>{picked.t.source === 'gps' ? `Live · updated ${picked.t.ago} ago` : `Last activity · ${picked.t.ago} ago`}</span>
            </span>
          </div>
        ) : (
          !searching && <p className="mx-auto w-fit rounded-full bg-white/95 px-4 py-2 text-[12.5px] font-medium text-slate-500 shadow-soft">Tap a vehicle to see where it is</p>
        )}
      </div>
    </div>
  )
}
