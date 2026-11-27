import { useState } from 'react'
import { getSession } from '../../data/session'
import { findParcels, recentParcels, fmtParcel, fmtDocketNo, GRID_ZONES, GRID_RACKS, digits } from '../../data/parcelLookup'
import LtFrame, { CARD } from '../../components/LtFrame'
import Icon from '../../components/Icon'

const TONE = {
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-700', ring: 'ring-emerald-200', icon: 'text-emerald-600', grad: 'from-emerald-50' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-700', ring: 'ring-amber-200', icon: 'text-amber-600', grad: 'from-amber-50' },
  sky: { bg: 'bg-sky-50', text: 'text-sky-700', ring: 'ring-sky-200', icon: 'text-sky-600', grad: 'from-sky-50' },
  orange: { bg: 'bg-orange-50', text: 'text-orange-700', ring: 'ring-orange-200', icon: 'text-brand-orange', grad: 'from-orange-50' },
  rose: { bg: 'bg-rose-50', text: 'text-rose-700', ring: 'ring-rose-200', icon: 'text-rose-600', grad: 'from-rose-50' },
}
const STATUS_ICON = { athub: 'warehouse', onway: 'truck', vehicle: 'truck', gate: 'clock', unloading: 'scan', issue: 'alert' }

function Chip({ status }) {
  const t = TONE[status.tone]
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold ring-1 ${t.bg} ${t.text} ${t.ring}`}>{status.label}</span>
}

function Field({ label, value }) {
  return (
    <div className="min-w-0 px-4 py-3">
      <p className="text-[11.5px] font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 break-words text-[14.5px] font-bold leading-snug">{value || '—'}</p>
    </div>
  )
}

// Small floor plan of the hub: zones A to D by racks 1 to 12, the parcel's cell lit.
function FloorPlan({ slot }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
      <div className="flex gap-2">
        <div className="flex flex-col justify-between py-0.5">
          {GRID_ZONES.map((z) => <span key={z} className={`flex h-6 w-4 items-center justify-center text-[11px] font-extrabold ${z === slot.zone ? 'text-brand-orange' : 'text-slate-400'}`}>{z}</span>)}
        </div>
        <div className="grid flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${GRID_RACKS}, minmax(0, 1fr))` }}>
          {GRID_ZONES.flatMap((z) => Array.from({ length: GRID_RACKS }, (_, i) => {
            const on = z === slot.zone && i + 1 === slot.rack
            return <span key={`${z}${i}`} className={`h-6 rounded-md ${on ? 'bg-brand-orange shadow-[0_0_0_3px_rgba(249,115,22,.25)]' : z === slot.zone ? 'bg-slate-200' : 'bg-white ring-1 ring-slate-200'}`} />
          }))}
        </div>
      </div>
      <p className="mt-2 text-center text-[11.5px] font-medium text-slate-400">Racks 1 to {GRID_RACKS}</p>
    </div>
  )
}

function Detail({ r }) {
  const t = TONE[r.status.tone]
  const d = r.docket
  return (
    <>
      <div className={`overflow-hidden ${CARD}`}>
        <div className={`bg-gradient-to-b ${t.grad} to-white px-5 pb-5 pt-5`}>
          <div className="flex items-center gap-3">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-soft ring-1 ${t.ring} ${t.icon}`}><Icon name={STATUS_ICON[r.status.key]} className="h-6 w-6" strokeWidth={2} /></span>
            <div className="min-w-0">
              <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">Parcel status</p>
              <p className={`text-[20px] font-extrabold leading-tight tracking-tight ${t.text}`}>{r.status.label}</p>
            </div>
          </div>
          <p className="mt-4 text-[26px] font-extrabold tabular-nums leading-none tracking-tight">{fmtParcel(r.packId)}</p>
          <p className="mt-1.5 text-[13px] font-medium text-slate-500">Parcel {r.index} of {r.total} · Docket {fmtDocketNo(d.number)}</p>
        </div>
        <div className="flex items-center gap-3.5 border-t border-slate-100 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="warehouse" className="h-5 w-5" strokeWidth={2} /></span>
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-slate-500">{r.stored ? 'In hub' : r.status.key === 'onway' || r.status.key === 'vehicle' ? 'Going to hub' : 'Hub'}</p>
            <p className="truncate text-[16px] font-extrabold leading-tight tracking-tight">{r.hubName}</p>
          </div>
        </div>
      </div>

      {r.slot && (
        <div className={`${CARD} mt-4 p-4`}>
          <div className="flex items-baseline justify-between">
            <h2 className="text-[17px] font-extrabold tracking-tight">Where in the hub</h2>
            <span className="rounded-full bg-orange-50 px-3 py-1 text-[14px] font-extrabold tabular-nums text-brand-orange ring-1 ring-orange-200">{r.slot.label}</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {[['Zone', r.slot.zone], ['Rack', String(r.slot.rack).padStart(2, '0')], ['Shelf', `Level ${r.slot.level}`]].map(([l, v]) => (
              <div key={l} className="rounded-2xl bg-slate-50 py-3 text-center ring-1 ring-slate-200"><p className="text-[11.5px] font-medium text-slate-500">{l}</p><p className="mt-0.5 text-[20px] font-extrabold leading-none tracking-tight">{v}</p></div>
            ))}
          </div>
          <div className="mt-3"><FloorPlan slot={r.slot} /></div>
        </div>
      )}

      {r.status.key === 'issue' && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl bg-rose-50 p-4 ring-1 ring-rose-200">
          <Icon name="alert" className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" strokeWidth={2.2} />
          <p className="text-[13.5px] font-semibold leading-snug text-rose-800">This parcel was marked {r.status.label.toLowerCase()} while unloading. Ops has been told.</p>
        </div>
      )}

      <div className={`${CARD} mt-4 p-4`}>
        <h2 className="mb-3 text-[17px] font-extrabold tracking-tight">Journey</h2>
        <ol>
          {r.steps.map((st, i) => (
            <li key={st.label} className="flex gap-3.5">
              <span className="flex flex-col items-center">
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${st.state === 'done' ? 'bg-emerald-500 text-white' : st.state === 'now' ? 'bg-brand-orange text-white ring-4 ring-orange-100' : 'bg-slate-100 ring-1 ring-slate-200'}`}>
                  {st.state === 'done' && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3.2} />}
                </span>
                {i < r.steps.length - 1 && <span className={`my-1 w-0.5 flex-1 ${st.state === 'done' ? 'bg-emerald-300' : 'bg-slate-200'}`} />}
              </span>
              <div className={`flex min-w-0 flex-1 items-start justify-between gap-2 ${i < r.steps.length - 1 ? 'pb-4' : ''}`}>
                <div className="min-w-0">
                  <p className={`text-[14.5px] font-bold leading-6 ${st.state === 'next' ? 'text-slate-400' : ''}`}>{st.label}</p>
                  {st.state !== 'next' && st.sub && <p className="truncate text-[12.5px] text-slate-500">{st.sub}</p>}
                </div>
                {st.at && st.state !== 'next' && <p className="shrink-0 text-[12.5px] font-semibold leading-6 text-slate-500">{st.at}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className={`${CARD} mt-4 overflow-hidden`}>
        <h2 className="px-4 pb-1 pt-4 text-[17px] font-extrabold tracking-tight">Docket details</h2>
        <div className="grid grid-cols-2 divide-x divide-slate-100">
          <div className="divide-y divide-slate-100"><Field label="Docket number" value={fmtDocketNo(d.number)} /><Field label="Client" value={r.client} /><Field label="Weight" value={d.weight ? `${d.weight} kg${d.vol ? ` · vol ${d.vol} kg` : ''}` : '—'} /></div>
          <div className="divide-y divide-slate-100"><Field label="Parcels" value={d.pkgs ? `${d.pkgs}` : String(r.total)} /><Field label="Consignee" value={d.consignee} /><Field label="E-way bill" value={d.eway} /></div>
        </div>
        <div className="border-t border-slate-100"><Field label="Picked up from" value={`${r.consignor?.name || ''} · ${r.address}`} /></div>
        <div className="border-t border-slate-100"><Field label="Pickup" value={r.pickupId} /></div>
      </div>

      {r.veh && (
        <div className={`${CARD} mt-4 flex items-center gap-3.5 p-4`}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600"><Icon name="truck" className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-medium text-slate-500">Brought by</p>
            <p className="truncate text-[15.5px] font-extrabold leading-tight tracking-tight">{r.veh.plate}</p>
            <p className="truncate text-[12.5px] text-slate-500">{r.veh.driver} · {r.veh.partner}</p>
          </div>
          {r.veh.phone && <a href={`tel:${r.veh.phone}`} aria-label={`Call ${r.veh.driver}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900/10 text-slate-900 active:scale-95"><Icon name="phone" className="h-5 w-5" strokeWidth={2.2} /></a>}
        </div>
      )}
    </>
  )
}

export default function Lookup() {
  const hub = getSession()?.hub
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)
  const recent = recentParcels(hub)
  const results = findParcels(q)
  const typed = digits(q).length
  const open = sel ? results.find((r) => r.packId === sel) : results.length === 1 ? results[0] : null

  const row = (r) => (
    <button key={r.packId} onClick={() => { setQ(r.packId); setSel(r.packId) }} className={`${CARD} flex w-full items-center gap-3 p-3.5 text-left transition active:scale-[.99]`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${TONE[r.status.tone].bg} ${TONE[r.status.tone].icon}`}><Icon name={STATUS_ICON[r.status.key]} className="h-5 w-5" strokeWidth={2} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-extrabold tabular-nums leading-tight tracking-tight">{fmtParcel(r.packId)}</span>
        <span className="block truncate text-[12.5px] text-slate-500">{r.client} · Docket {fmtDocketNo(r.docket.number)}</span>
      </span>
      <Chip status={r.status} />
    </button>
  )

  return (
    <LtFrame title="Parcel lookup" subtitle="Find any parcel across the network" back>
      <div className="flex items-center gap-2">
        <label className="relative block flex-1">
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" strokeWidth={2} />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value.replace(/[^\d ]/g, '')); setSel(null) }}
            inputMode="numeric"
            placeholder="Parcel or docket number"
            className="h-14 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-11 text-[16px] font-semibold tabular-nums outline-none shadow-soft transition placeholder:font-medium placeholder:text-slate-400 focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/10"
          />
          {q && <button onClick={() => { setQ(''); setSel(null) }} aria-label="Clear" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-100 text-slate-500 active:bg-slate-200"><Icon name="x" className="h-4 w-4" strokeWidth={2.6} /></button>}
        </label>
        <button onClick={() => { if (recent[0]) { setQ(recent[0].packId); setSel(null) } }} aria-label="Scan a parcel" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-orange text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,.6)] transition active:scale-95"><Icon name="scan" className="h-6 w-6" strokeWidth={2.2} /></button>
      </div>

      {typed < 6 && (
        <>
          <p className="mt-3 px-1 text-[13px] text-slate-500">Type at least 6 digits of the parcel number or docket number, or scan the label.</p>
          {recent.length > 0 && (
            <section className="mt-6">
              <h2 className="mb-3 text-[18px] font-extrabold tracking-tight">Recent at your hub</h2>
              <div className="space-y-3">{recent.map(row)}</div>
            </section>
          )}
        </>
      )}

      {typed >= 6 && results.length === 0 && (
        <div className={`${CARD} mt-5 px-6 py-10 text-center`}>
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Icon name="search" className="h-7 w-7" /></span>
          <p className="mt-3 text-[17px] font-extrabold tracking-tight">No parcel found</p>
          <p className="mt-1 text-[13.5px] text-slate-500">Check the number and try again. Parcels show up once the driver scans them at pickup.</p>
        </div>
      )}

      {open ? (
        <div className="mt-5">
          {results.length > 1 && <button onClick={() => setSel(null)} className="mb-3 flex items-center gap-1 text-[13.5px] font-bold text-[#C2410C] active:opacity-60"><Icon name="chevronLeft" className="h-4 w-4" strokeWidth={2.6} />All {results.length} results</button>}
          <Detail r={open} />
        </div>
      ) : typed >= 6 && results.length > 1 && (
        <section className="mt-5">
          <h2 className="mb-3 text-[18px] font-extrabold tracking-tight">{results.length} parcels found</h2>
          <div className="space-y-3">{results.map(row)}</div>
        </section>
      )}
    </LtFrame>
  )
}
