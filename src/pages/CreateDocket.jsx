import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useDraft, getDraft, draftKey, clearDraft } from '../data/docketDrafts'
import { getPickup, saveFieldDetails, docketSlots, finishDockets } from '../data/prs'
import { getSession } from '../data/session'
import TopBar from '../components/TopBar'
import Icon from '../components/Icon'
import DocketSheet from '../components/DocketSheet'
import { COPY_OPTIONS } from '../components/docketSheetHtml.js'
import { Button, ActionBar, Card, Chip } from '../components/ui'
import {
  MODE, MODE_LABEL, PAYMENT_TERM, PAYMENT_TERM_LABEL, RISK_COVER, RISK_COVER_LABEL, POD_TYPE, POD_TYPE_LABEL, clientTermsFor,
  CONTENT_TYPES, HAZARD_CLASSES, BOX_MASTER, addBoxToMaster, emptyPackageRow, packageVolumeCft,
  peekNextDocketNumber, allocateDocketNumber, fmtDocket,
  exemptGoodsFor, goodsByHsn, searchGoods,
  fetchEwayBill, generateEwayBill, updateEwayPartB, isPlausibleEwayBillNumber, OUR_GSTIN, INDIAN_STATES, ewayNeedCheck,
  odaRateFor, pricingAllowedFor, priceDocket, chargeableKg, MIN_CHARGEABLE_KG, clientIdOf, cftToKgFor, volumetricWeightKg,
  CONSIGNEE_MASTER, addConsignee,
} from '../data/docketKit'

// ---- Create Docket, mobile ----------------------------------------------------------------------
// The same flow as the console's Create Docket (src/pages/docket/CreateDocket.jsx), reshaped for a
// phone: Mode first (the docket number follows it) → vehicle + e-Way Bill → consignor & consignee →
// goods (weight, count, box sizes) → pricing → document → terms → Generate → full preview → Create.
// Once created the docket is locked and the driver carries on to Print Labels.

const INP = 'h-12 w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 disabled:bg-slate-50'
const SEL = `${INP} appearance-none pr-8`
const LBL = 'mb-1.5 block text-[13px] font-semibold text-slate-600'

function Fld({ label, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      {(label || hint) && (
        <span className="mb-1.5 flex items-baseline justify-between gap-2">
          <span className="text-[13px] font-semibold text-slate-600">{label}</span>
          {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
        </span>
      )}
      {children}
    </label>
  )
}

function Input({ label, hint, className, ...props }) {
  return <Fld label={label} hint={hint} className={className}><input {...props} className={INP} /></Fld>
}

function Select({ label, value, onChange, children, className }) {
  return (
    <Fld label={label} className={className}>
      <span className="relative block">
        <select value={value} onChange={onChange} className={`${SEL} ${value ? '' : 'text-slate-400'}`}>{children}</select>
        <Icon name="chevronDown" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </span>
    </Fld>
  )
}

function Sec({ title, action, children }) {
  return (
    <Card className="space-y-3.5 !rounded-3xl !border-slate-200/80 p-4 shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[16px] font-extrabold tracking-tight text-slate-900">{title}</h3>
        {action}
      </div>
      {children}
    </Card>
  )
}

function BlockHead({ icon, title, right }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-brand-orange"><Icon name={icon} className="h-[17px] w-[17px]" strokeWidth={2} /></span>
      <h3 className="min-w-0 flex-1 text-[16px] font-extrabold tracking-tight">{title}</h3>
      {right}
    </div>
  )
}

function Seg({ options, value, onChange, equal }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-2xl bg-slate-100 p-1 text-[13.5px]">
      {options.map((o) => (
        <button
          key={o.value} type="button" onClick={() => onChange(o.value)}
          className={`min-h-10 whitespace-nowrap rounded-xl px-3 font-bold transition ${equal ? 'flex-1' : ''} ${value === o.value ? 'bg-brand-orange text-white shadow-soft' : 'text-slate-500'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Check({ checked, onChange, disabled, children, tone = 'orange' }) {
  const accent = { orange: 'accent-brand-orange', rose: 'accent-rose-500', amber: 'accent-amber-500', emerald: 'accent-emerald-600' }[tone]
  return (
    <label className={`flex min-h-9 items-center gap-2.5 text-sm text-slate-700 ${disabled ? 'opacity-60' : ''}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange?.(e.target.checked)} className={`h-5 w-5 rounded border-slate-300 ${accent}`} />
      {children}
    </label>
  )
}

const rs = (n) => `₹${Number(n).toLocaleString('en-IN')}`
const normText = (x) => String(x ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')
const sameVehicle = (a, b) => String(a ?? '').replace(/[^a-z0-9]/gi, '').toUpperCase() === String(b ?? '').replace(/[^a-z0-9]/gi, '').toUpperCase()

// ---- Box sizes ----------------------------------------------------------------------------------
function BoxSizeRows({ rows, setRows, totalBoxes, cftToKg }) {
  const [boxes, setBoxes] = useState(() => [...BOX_MASTER])
  const [unit, setUnit] = useState('cm')
  const [creatingFor, setCreatingFor] = useState(null)
  const [nb, setNb] = useState({ l: '', b: '', h: '' })
  const toUnit = (cm) => (unit === 'in' ? Math.round((Number(cm) / 2.54) * 10) / 10 : cm)
  const toCm = (v) => (unit === 'in' ? Math.round(Number(v) * 2.54 * 10) / 10 : Number(v))
  const dims = (x) => `${toUnit(x.l)}×${toUnit(x.b)}×${toUnit(x.h)}`
  const covered = rows.reduce((n, r) => n + (Number(r.qty) || 0), 0)
  const upd = (id, patch) => setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  const addRow = () => setRows((prev) => {
    const left = totalBoxes - prev.reduce((n, r) => n + (Number(r.qty) || 0), 0)
    if (left > 0) return [...prev, { ...emptyPackageRow(), qty: left }]
    const donor = [...prev].reverse().find((r) => Number(r.qty) > 1)
    const next = donor ? prev.map((r) => (r.id === donor.id ? { ...r, qty: Number(r.qty) - 1 } : r)) : prev
    return [...next, { ...emptyPackageRow(), qty: 1 }]
  })
  const small = 'h-10 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2 text-[15px] tabular-nums focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20'
  const tile = 'h-12 w-full min-w-0 rounded-2xl border-0 bg-slate-50 px-3.5 text-[15px] font-semibold ring-1 ring-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-orange'

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[15px] font-extrabold tracking-tight"><span aria-hidden="true">📦</span> Box size <span className="text-[12px] font-medium text-slate-400">1 CFT = {cftToKg} kg</span></span>
        <span className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
          {['cm', 'in'].map((u) => (
            <button key={u} type="button" onClick={() => setUnit(u)} className={`rounded-md px-2.5 py-1 ${unit === u ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400'}`}>{u}</button>
          ))}
        </span>
      </div>
      {rows.map((row) => (
        <div key={row.id} className="space-y-2">
          <div className={`grid items-center gap-2 ${rows.length > 1 ? 'grid-cols-[minmax(0,1fr)_4.75rem_2.25rem]' : 'grid-cols-[minmax(0,1fr)_4.75rem]'}`}>
            <span className="relative block">
              <select
                aria-label="Box size" value={row.boxId}
                onChange={(e) => {
                  if (e.target.value === '__create') { setCreatingFor(row.id); setNb({ l: '', b: '', h: '' }); return }
                  const x = boxes.find((bx) => bx.id === e.target.value)
                  upd(row.id, x ? { boxId: x.id, label: x.name, l: x.l, b: x.b, h: x.h } : { boxId: '', label: '', l: '', b: '', h: '' })
                }}
                className={`${tile} appearance-none pr-8 ${row.boxId ? 'text-brand-navy' : 'font-normal text-slate-400'}`}
              >
                <option value="">{`Select box (${unit})`}</option>
                {boxes.map((x) => <option key={x.id} value={x.id}>{x.name} — {dims(x)} {unit}</option>)}
                <option value="__create">+ Create new box…</option>
              </select>
              <Icon name="chevronDown" className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </span>
            <input aria-label="Quantity" type="number" inputMode="numeric" min="1" disabled={!row.boxId} value={row.qty} onChange={(e) => upd(row.id, { qty: e.target.value })} className={`${tile} px-1 text-center text-[18px] font-extrabold tabular-nums disabled:text-slate-300`} />
            {rows.length > 1 && (
            <button type="button" onClick={() => setRows((p) => (p.length > 1 ? p.filter((r) => r.id !== row.id) : p))} className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-400 disabled:opacity-30" aria-label="Remove size">
              <Icon name="x" className="h-4 w-4" />
            </button>
            )}
          </div>
          {creatingFor === row.id && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="grid grid-cols-3 gap-2">
                {[['l', 'L'], ['b', 'B'], ['h', 'H']].map(([k, t]) => (
                  <label key={k} className="block"><span className="mb-1 block text-[11px] text-slate-500">{t} ({unit})</span>
                    <input type="number" inputMode="decimal" min="1" value={nb[k]} onChange={(e) => setNb({ ...nb, [k]: e.target.value })} className={small} />
                  </label>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <Button size="sm" disabled={!(Number(nb.l) > 0 && Number(nb.b) > 0 && Number(nb.h) > 0)} onClick={() => {
                  const x = addBoxToMaster({ l: toCm(nb.l), b: toCm(nb.b), h: toCm(nb.h) })
                  setBoxes([...BOX_MASTER])
                  upd(row.id, { boxId: x.id, label: x.name, l: x.l, b: x.b, h: x.h })
                  setCreatingFor(null)
                }}>Add box</Button>
                <button type="button" onClick={() => setCreatingFor(null)} className="text-xs font-medium text-slate-500">Cancel</button>
              </div>
            </div>
          )}
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <button type="button" onClick={addRow} className="inline-flex min-h-9 items-center gap-2 text-[13.5px] font-bold text-brand-navy active:opacity-60">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-orange text-white"><Icon name="plus" className="h-3.5 w-3.5" strokeWidth={3} /></span>
          Add another size
        </button>
        {totalBoxes > 0 && (
          <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${covered === totalBoxes ? 'bg-emerald-50 text-emerald-700' : covered > totalBoxes ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-700'}`}>
            {covered === totalBoxes ? `✓ All ${totalBoxes} boxes sized` : covered > totalBoxes ? `${covered - totalBoxes} too many — ${totalBoxes} boxes` : `${covered} of ${totalBoxes} sized — ${totalBoxes - covered} left`}
          </span>
        )}
      </div>
          </div>
  )
}

// ---- Goods picker (pick fills description + HSN together) ------------------------------------------
// Mode slider: a pill thumb glides between the four modes; tap, or press and drag across them.
const MODE_ICON = {
  surface: <Icon name="truck" className="h-[22px] w-[22px]" strokeWidth={2} />,
  air: <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 10h4a2 2 0 0 1 0 4h-4l-4 7H9l2-7H7l-2 2H2l2-4-2-4h3l2 2h4L9 3h3z" /></svg>,
  rail: <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="3" width="14" height="14" rx="3" /><path d="M5 11h14M9 21l2-4M15 21l-2-4" /><circle cx="9" cy="14" r=".6" /><circle cx="15" cy="14" r=".6" /></svg>,
  sea: <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20c1 1 3 1 4 0s3-1 4 0 3 1 4 0 3-1 4 0 2 1 4 0M4 17l-1-5 18-5-2.3 8M12 3v4M8 8.5 7.5 12M15.5 8l-.5 3.5" /></svg>,
}
function ModeSlider({ value, onChange, disabled = false }) {
  const items = Object.values(MODE)
  const idx = items.indexOf(value)
  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.min(items.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * items.length)))
    if (items[i] !== value) onChange(items[i])
  }
  return (
    <div
      role="radiogroup" aria-label="Mode" aria-disabled={disabled}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pick(e) }}
      onPointerMove={(e) => { if (e.buttons) pick(e) }}
      className={`relative grid flex-1 touch-none select-none grid-cols-4 rounded-2xl bg-slate-100 p-1 ${disabled ? 'pointer-events-none opacity-60' : ''}`}
    >
      {idx >= 0 && (
        <span
          className="pointer-events-none absolute bottom-1 left-1 top-1 rounded-xl bg-brand-orange shadow-[0_8px_18px_-8px_rgba(217,79,28,0.7)] transition-transform duration-300 ease-[cubic-bezier(.34,1.4,.64,1)]"
          style={{ width: 'calc((100% - 8px) / 4)', transform: `translateX(${idx * 100}%)` }}
        />
      )}
      {items.map((m) => (
        <button key={m} type="button" role="radio" aria-checked={m === value} className={`relative z-10 flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[12px] font-bold transition-colors ${m === value ? 'text-white' : 'text-slate-500'}`}>
          {MODE_ICON[m]}
          {MODE_LABEL[m]}
        </button>
      ))}
    </div>
  )
}

function GoodsPicker({ value, onChange, onPick }) {
  const [open, setOpen] = useState(false)
  const results = searchGoods(value)
  return (
    <div>
      <input
        value={value} aria-label="Goods description" placeholder="Search goods or type — e.g. Cosmetics" className={INP}
        onChange={(e) => { onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && results.length > 0 && (
        <ul className="mt-1 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-card">
          {results.map((g) => (
            <li key={g.hsn + g.name}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { onPick(g); setOpen(false) }} className="flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left active:bg-slate-50">
                <span className="truncate text-sm text-slate-800">{g.name}</span>
                <span className="shrink-0 font-mono text-xs text-slate-400">{g.hsn}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ---- Consignee picker: search the master, or create one inline ------------------------------------------
function PartyPicker({ value, onPick, autoOpen = false }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(autoOpen)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', address: '', city: '', pincode: '' })
  const needle = q.trim().toLowerCase()
  const options = CONSIGNEE_MASTER
    .flatMap((party) => party.sites.map((site) => ({ key: `${party.id}|${site.id}`, party, site })))
    .filter((o) => !needle || `${o.party.partyName} ${o.site.label} ${o.site.address} ${o.site.city} ${o.site.pincode}`.toLowerCase().includes(needle))
  const fill = (party, site) => onPick({
    name: party.sites.length > 1 && site.label && site.label !== 'Main' ? `${party.partyName} — ${site.label}` : party.partyName,
    address: site.address, city: site.city, pincode: site.pincode,
  })
  const formOk = form.name.trim() && form.city.trim() && /^\d{6}$/.test(form.pincode)

  return (
    <div>
      <input
        role="combobox" aria-expanded={open} aria-label="Choose consignee" autoComplete="off" className={INP}
        value={open ? q : value} placeholder="Search consignee…"
        onFocus={() => { setQ(''); setOpen(true) }}
        onChange={(e) => { setQ(e.target.value); setOpen(true) }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && (
        <div className="mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
          <div className="max-h-52 overflow-y-auto">
            {options.map((o) => (
              <button key={o.key} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { fill(o.party, o.site); setOpen(false) }} className="block min-h-11 w-full px-3 py-2 text-left active:bg-slate-50">
                <span className="block truncate text-sm text-slate-800">{o.party.partyName}{o.party.sites.length > 1 ? ` · ${o.site.label}` : ''}</span>
                <span className="block truncate text-[11px] text-slate-400">{o.site.address}, {o.site.city} {o.site.pincode}</span>
              </button>
            ))}
            {options.length === 0 && <p className="px-3 py-3 text-xs text-slate-400">No consignee matches “{q}”</p>}
          </div>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setForm({ name: q, address: '', city: '', pincode: '' }); setOpen(false); setAdding(true) }} className="block min-h-11 w-full border-t border-slate-100 px-3 text-left text-[13px] font-semibold text-brand-orange-dark">+ Create consignee</button>
        </div>
      )}
      {adding && (
        <div className="mt-2 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-sm font-semibold text-slate-900">New consignee</p>
          <Input label="Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="City *" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <Input label="Pincode *" inputMode="numeric" maxLength={6} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })} />
          </div>
          <div className="flex items-center gap-3">
            <Button size="md" disabled={!formOk} onClick={() => { const row = addConsignee(form); fill(row, row.sites[0]); setAdding(false) }}>Save consignee</Button>
            <button type="button" onClick={() => setAdding(false)} className="text-sm font-medium text-slate-500">Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}

// ---- e-Way Bill: generate on behalf of the consignor -------------------------------------------------------
function EwayGenerateForm({ initial, onGenerated, onCancel }) {
  const [v, setV] = useState({
    invoiceNo: initial.invoiceNo, invoiceDate: initial.invoiceDate || new Date().toISOString().slice(0, 10), invoiceValue: initial.invoiceValue,
    consigneeName: initial.consigneeName, consigneeGstin: initial.consigneeGstin,
    consigneeCity: initial.consigneeCity, consigneeState: '', consigneePincode: initial.consigneePincode,
    goodsDescription: initial.goodsDescription, hsn: initial.hsn || '', quantity: initial.quantity, unit: 'BOX', distanceKm: '',
  })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setV((p) => ({ ...p, [k]: e.target.value }))
  const valid = v.invoiceNo.trim() && v.invoiceValue && v.consigneeName.trim() && /^\d{6}$/.test(v.consigneePincode) &&
    v.consigneeCity.trim() && v.consigneeState && v.goodsDescription.trim() && /^\d{4,8}$/.test(v.hsn) && v.quantity && Number(v.distanceKm) > 0
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-[13px] font-semibold text-slate-700">Generate e-Way Bill for the consignor <span className="font-normal text-slate-400">— Part A from their invoice</span></p>
      <Input label="Invoice no. *" value={v.invoiceNo} onChange={set('invoiceNo')} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Invoice date *" type="date" value={v.invoiceDate} onChange={set('invoiceDate')} />
        <Input label="Value (₹) *" type="number" inputMode="decimal" value={v.invoiceValue} onChange={set('invoiceValue')} />
      </div>
      <Input label="Consignee name *" value={v.consigneeName} onChange={set('consigneeName')} />
      <Input label="Consignee GSTIN" value={v.consigneeGstin} onChange={set('consigneeGstin')} placeholder="Blank = URP" />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Pincode *" inputMode="numeric" maxLength={6} value={v.consigneePincode} onChange={set('consigneePincode')} />
        <Input label="City *" value={v.consigneeCity} onChange={set('consigneeCity')} />
      </div>
      <Select label="State *" value={v.consigneeState} onChange={set('consigneeState')}>
        <option value="">Select</option>
        {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
      </Select>
      <Input label="Goods description *" value={v.goodsDescription} onChange={set('goodsDescription')} />
      <div className="grid grid-cols-2 gap-3">
        <Input label="HSN code *" inputMode="numeric" value={v.hsn} onChange={set('hsn')} placeholder="4–8 digits" />
        <Input label="Quantity *" type="number" inputMode="numeric" value={v.quantity} onChange={set('quantity')} />
      </div>
      <Input label="Distance (km) *" type="number" inputMode="numeric" value={v.distanceKm} onChange={set('distanceKm')} />
      <div className="flex items-center gap-3">
        <Button size="md" disabled={!valid || busy} onClick={async () => { setBusy(true); onGenerated(await generateEwayBill(v)) }}>{busy ? 'Generating…' : 'Generate e-Way Bill'}</Button>
        <button type="button" onClick={onCancel} className="text-sm font-medium text-slate-500">Cancel</button>
      </div>
    </div>
  )
}

const EWAY_CASES = [
  ['Bill is assigned to LetsTransport', 'Enter the number and Fetch & validate. Invoice, consignee, goods and validity fill in automatically.'],
  ['Bill exists but is not assigned to us', 'Ask the consignor to add our GSTIN as transporter, then Fetch again. Or Continue unverified — enter invoice, consignee and goods by hand; the docket is marked "not verified".'],
  ['No bill yet, but one is needed', 'Use Generate e-Way Bill — LetsTransport raises it from the invoice details, and the bill number fills in.'],
  ['Not needed — value up to ₹50,000', 'Switch E-Way Bill required to No and enter the invoice value. Distance never makes a small consignment need one.'],
  ['Not needed — exempt goods', 'Enter the goods HSN on the No tab, e.g. jewellery, currency, fresh milk. Exemption is decided by the goods, not by a tick.'],
  ['Needed at any value', 'Inter-state job-work and inter-state handicraft goods always need a bill — No is blocked for these.'],
  ['Value above ₹50,000', 'A bill is required whatever the distance. Several invoices to one consignee in one vehicle add up — enter the combined value.'],
]
function EwayInfoSheet({ onClose }) {
  return (
    <div className="absolute inset-0 z-30 flex items-end bg-slate-900/40" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[80%] w-full overflow-y-auto rounded-t-3xl bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[15px] font-semibold text-slate-900">E-Way Bill — possible cases</h3>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center text-slate-400" aria-label="Close"><Icon name="x" className="h-5 w-5" /></button>
        </div>
        <ol className="mt-3 space-y-3.5">
          {EWAY_CASES.map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-orange/10 text-[11px] font-semibold text-brand-orange-dark">{i + 1}</span>
              <div><p className="text-sm font-medium text-slate-800">{t}</p><p className="mt-0.5 text-xs text-slate-500">{d}</p></div>
            </li>
          ))}
        </ol>
        <Button block variant="secondary" className="mt-5" onClick={onClose}>Got it</Button>
      </div>
    </div>
  )
}

// ---- Docket sheet viewer (fit vs readable-size) ------------------------------------------------------------
export function SheetViewer({ docket }) {
  const [zoom, setZoom] = useState(false)
  const [copies, setCopies] = useState([COPY_OPTIONS[0]])
  const toggle = (c) => setCopies((cur) => (cur.includes(c) ? (cur.length > 1 ? cur.filter((x) => x !== c) : cur) : COPY_OPTIONS.filter((x) => cur.includes(x) || x === c)))
  const pages = []
  for (let i = 0; i < copies.length; i += 2) pages.push(copies.slice(i, i + 2))
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-100 p-1">
        {COPY_OPTIONS.map((c) => (
          <button key={c} type="button" onClick={() => toggle(c)} aria-pressed={copies.includes(c)} className={`min-h-10 rounded-xl px-1 text-[12px] font-bold leading-tight transition ${copies.includes(c) ? 'bg-white text-brand-orange-dark shadow-sm ring-1 ring-slate-200' : 'text-slate-500'}`}>{c.replace(' Copy', '')}</button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">A4 half · 210 × 148.5 mm</p>
        <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[12px] font-semibold">
          {[[false, 'Fit'], [true, 'Zoom']].map(([z, t]) => (
            <button key={t} type="button" onClick={() => setZoom(z)} className={`rounded-md px-3 py-1 ${zoom === z ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400'}`}>{t}</button>
          ))}
        </div>
      </div>
      {zoom ? (
        <div className="space-y-3">
          {copies.map((c) => (
            <div key={c} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 p-1.5">
              <DocketSheet docket={docket} copy={c} zoom={0.85} />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl bg-slate-200/70 p-3">
          {pages.map((pair, pi) => (
            <div key={pi}>
              {/* each A4 page carries two half-sheet copies: top half and bottom half, cut along the dotted line */}
              <div className="relative w-full overflow-hidden bg-white shadow-[0_10px_30px_-10px_rgba(15,23,42,0.45)] ring-1 ring-slate-300/70" style={{ aspectRatio: '210 / 297' }}>
                {pair.map((c, i) => (
                  <div key={c} className="absolute inset-x-0 p-[1.5%]" style={{ top: i === 0 ? 0 : '50%' }}><DocketSheet docket={docket} copy={c} /></div>
                ))}
                <div className="absolute inset-x-0 border-t border-dashed border-slate-300" style={{ top: '50%' }} />
              </div>
              {pages.length > 1 && <p className="mt-1.5 text-center text-[11px] font-medium text-slate-500">Page {pi + 1} of {pages.length}</p>}
            </div>
          ))}
          <p className="text-center text-[11px] font-medium text-slate-500">A4 page · print, cut along the dotted line</p>
        </div>
      )}
      {zoom && <p className="text-center text-[11px] text-slate-400">Scroll sideways and down to read the whole sheet</p>}
    </div>
  )
}

export default function CreateDocket() {
  const { id } = useParams()
  const [qs] = useSearchParams()
  const slot = qs.get('slot') === null ? null : Number(qs.get('slot'))
  const editing = qs.get('edit') === '1'
  const navigate = useNavigate()
  const pickup = getPickup(id)
  const session = getSession()
  if (!pickup) return null
  return <DocketFlow key={`${id}-${slot}`} pickup={pickup} session={session} navigate={navigate} slot={slot} editing={editing} bill={qs.get('bill') || ''} noBill={qs.get('nobill') === '1'} />
}

function DocketFlow({ pickup, session, navigate, slot = null, editing = false, bill = '', noBill = false }) {
  const dKey = draftKey(pickup.id, slot)
  const saved = getDraft(dKey)
  if (saved.ewayStatus === 'loading') saved.ewayStatus = 'idle'
  if (saved.partB?.busy) saved.partB = { ...saved.partB, busy: false }
  const clientId = clientIdOf(pickup.client)
  const vehicleNo = session?.vehicle ?? ''
  const pricingAllowed = pricingAllowedFor(clientId)
  const cfg = clientTermsFor(clientId)
  const [doneAsk, setDoneAsk] = useState(false)
  const [termAsk, setTermAsk] = useState(null) // asks before a client-configured default is changed

  const [mode, setMode] = useDraft(saved, 'mode', '')
  const [step, setStep] = useDraft(saved, 'step', 0)
  const scrollRef = useRef(null)
  useEffect(() => { scrollRef.current?.scrollTo(0, 0) }, [step])
  const [showCharges, setShowCharges] = useDraft(saved, 'showCharges', false)
  const [showInsurance, setShowInsurance] = useDraft(saved, 'showInsurance', false)
  const [previewing, setPreviewing] = useState(false)
  const [generated, setGenerated] = useState(null)
  const [shareNote, setShareNote] = useState('')

  // Consignor = the pickup's own party (locked unless confirmed); consignee is picked from the master.
  const [consignorName, setConsignorName] = useDraft(saved, 'consignorName', pickup.client)
  const [consignorAddress, setConsignorAddress] = useDraft(saved, 'consignorAddress', pickup.address)
  const [consignorCity, setConsignorCity] = useDraft(saved, 'consignorCity', pickup.city)
  const [consignorPincode, setConsignorPincode] = useDraft(saved, 'consignorPincode', pickup.pincode)
  const [consignorEditable, setConsignorEditable] = useDraft(saved, 'consignorEditable', false)
  const [confirmConsignorEdit, setConfirmConsignorEdit] = useState(false)
  const [consigneeName, setConsigneeName] = useDraft(saved, 'consigneeName', '')
  const [consigneeAddress, setConsigneeAddress] = useDraft(saved, 'consigneeAddress', '')
  const [consigneeCity, setConsigneeCity] = useDraft(saved, 'consigneeCity', '')
  const [consigneePincode, setConsigneePincode] = useDraft(saved, 'consigneePincode', '')
  const [consigneeGstin, setConsigneeGstin] = useDraft(saved, 'consigneeGstin', '')
  const [clientCode, setClientCode] = useDraft(saved, 'clientCode', clientId.toUpperCase()) // known from the client, never asked

  // e-Way Bill
  const [ewayBillNo, setEwayBillNo] = useDraft(saved, 'ewayBillNo', '')
  const [ewayStatus, setEwayStatus] = useDraft(saved, 'ewayStatus', 'idle') // idle | loading | done | error | notAssigned | unverified | generate | manual
  const [ewayError, setEwayError] = useDraft(saved, 'ewayError', '')
  const [ewayData, setEwayData] = useDraft(saved, 'ewayData', null)
  const [ewayInfoOpen, setEwayInfoOpen] = useState(false)
  const [genSoon, setGenSoon] = useState(false)
  const [consigneeChange, setConsigneeChange] = useState(false)
  const [consigneePicked, setConsigneePicked] = useState(false) // chosen by hand in this session
  const [ewayViewOpen, setEwayViewOpen] = useState(false)
  const [ewayDeclared, setEwayDeclared] = useDraft(saved, 'ewayDeclared', false)
  const [ewayMandatorySpecial, setEwayMandatorySpecial] = useDraft(saved, 'ewayMandatorySpecial', '')
  const [partB, setPartB] = useDraft(saved, 'partB', { vehicleNo: null, by: null, busy: false, was: null })

  // Goods
  const [actualWeightKg, setActualWeightKg] = useDraft(saved, 'actualWeightKg', '')
  const [packagesCount, setPackagesCount] = useDraft(saved, 'packagesCount', '')
  const [contentType, setContentType] = useDraft(saved, 'contentType', '')
  const [contentDescription, setContentDescription] = useDraft(saved, 'contentDescription', '')
  const [packageRows, setPackageRows] = useDraft(saved, 'packageRows', [emptyPackageRow()])
  const [handling, setHandling] = useDraft(saved, 'handling', [])
  const [hazardClass, setHazardClass] = useDraft(saved, 'hazardClass', '')
  const [unNumber, setUnNumber] = useDraft(saved, 'unNumber', '')

  // Document
  const [invoiceNo, setInvoiceNo] = useDraft(saved, 'invoiceNo', '')
  const [invoiceDate, setInvoiceDate] = useDraft(saved, 'invoiceDate', '')
  const [invoiceValue, setInvoiceValue] = useDraft(saved, 'invoiceValue', '')
  const [goodsDescription, setGoodsDescription] = useDraft(saved, 'goodsDescription', '')
  const [hsnCode, setHsnCode] = useDraft(saved, 'hsnCode', '')

  // Terms
  const [paymentTerm, setPaymentTerm] = useDraft(saved, 'paymentTerm', cfg.paymentTerm)
  const [riskCover, setRiskCover] = useDraft(saved, 'riskCover', cfg.riskCover)
  const [gstPayableBy, setGstPayableBy] = useDraft(saved, 'gstPayableBy', cfg.gstPayableBy)
  const [podType, setPodType] = useDraft(saved, 'podType', cfg.podType)
  const [policyNo, setPolicyNo] = useDraft(saved, 'policyNo', '')
  const [insuredValue, setInsuredValue] = useDraft(saved, 'insuredValue', '')

  const [printPricing, setPrintPricing] = useDraft(saved, 'printPricing', cfg.printPricing)
  const [chargeOverride, setChargeOverride] = useDraft(saved, 'chargeOverride', {})

  const started = !!mode
  const locked = !!generated
  const docketNumber = generated?.docketNumber ?? (editing ? pickup.dockets?.[slot]?.docketNumber : null) ?? (mode ? peekNextDocketNumber(mode) : null)

  const cftToKg = cftToKgFor(clientId, mode)
  const totalVolumeCft = useMemo(() => packageRows.reduce((s, r) => s + packageVolumeCft(r), 0), [packageRows])
  const volKg = useMemo(() => volumetricWeightKg(totalVolumeCft, cftToKg), [totalVolumeCft, cftToKg])
  const enteredActual = Number(actualWeightKg) || 0
  const chargeableWeight = chargeableKg(enteredActual, volKg)
  const totalBoxes = Number(packagesCount) || 0
  useEffect(() => {
    if (totalBoxes > 0) setPackageRows((rows) => (rows.length === 1 && Number(rows[0].qty) !== totalBoxes ? [{ ...rows[0], qty: totalBoxes }] : rows))
  }, [totalBoxes])

  const odaRate = odaRateFor(consigneePincode)
  const isOda = !!odaRate
  const appointment = false

  const chargesOn = {
    exception: false,
    fov: riskCover === RISK_COVER.OWNERS_RISK,
    fsc: true,
    ess: false,
    handling: chargeableWeight > 200,
    others: false,
    ...chargeOverride,
  }
  const pricing = useMemo(
    () => priceDocket({ clientId, actualWeightKg: enteredActual, volumetricWeightKg: volKg, appointment, isOda, odaRate, apply: chargesOn }),
    [JSON.stringify(chargesOn), clientId, enteredActual, volKg, isOda] // eslint-disable-line react-hooks/exhaustive-deps
  )

  // Arrived from the Dockets screen with a bill number (or "no e-way bill"): start from there.
  useEffect(() => {
    if (editing || ewayStatus !== 'idle' || ewayBillNo) return
    if (bill) { setEwayBillNo(bill); handleFetch(bill) } else if (noBill) setEwayStatus('manual')
  }, [])

  const ewayNeed = ewayNeedCheck({ value: Number(invoiceValue) || 0, hsn: hsnCode, exempt: exemptGoodsFor(hsnCode), special: ewayMandatorySpecial })
  const ewayReady = ewayStatus !== 'manual' ? ewayStatus === 'done' || ewayStatus === 'unverified' : true // None: nothing mandatory
  const canSubmit = !generated && !!mode && !!actualWeightKg && !!packagesCount && packageRows.every((r) => r.boxId) && consigneeName.trim() && ewayReady

  function applyEwayResult(r) {
    setEwayData(r)
    setPartB(r.partB?.vehicleNo ? { vehicleNo: r.partB.vehicleNo, by: 'bill', busy: false, was: null } : { vehicleNo: null, by: null, busy: false, was: null })
    setConsigneeGstin(r.consignee.gstin)
    setConsigneeName(r.consignee.name)
    setConsigneeCity(r.consignee.city)
    setConsigneePincode(r.consignee.pincode)
    setInvoiceNo(r.invoiceNo)
    if (r.invoiceDate) setInvoiceDate(r.invoiceDate)
    setInvoiceValue(String(r.invoiceValue))
    setGoodsDescription(r.goods.description)
    setHsnCode(r.goods.hsn ?? '')
    setEwayStatus('done')
  }
  // Back to blank when the e-Way Bill goes away — only the fields the bill filled.
  function restoreFromPickup() {
    if (!ewayData) return
    setConsigneeName(''); setConsigneeCity(''); setConsigneePincode(''); setConsigneeAddress(''); setConsigneeGstin('')
    setInvoiceNo((v) => (v === ewayData.invoiceNo ? '' : v))
    setInvoiceValue((v) => (v === String(ewayData.invoiceValue) ? '' : v))
    setGoodsDescription((v) => (v === ewayData.goods.description ? '' : v))
    setHsnCode((v) => (v === ewayData.goods.hsn ? '' : v))
    setEwayData(null)
  }
  async function handleFetch(no = ewayBillNo) {
    setEwayStatus('loading'); setEwayError('')
    try { applyEwayResult(await fetchEwayBill(no)) } catch (err) {
      if (err.code === 'NOT_ASSIGNED') { setEwayStatus('notAssigned'); setEwayError(err.message); return }
      setEwayStatus('error'); setEwayError(err.message)
    }
  }
  async function updatePartBVehicle() {
    const was = partB.vehicleNo
    setPartB((b) => ({ ...b, busy: true }))
    await updateEwayPartB(ewayBillNo, vehicleNo)
    setPartB({ vehicleNo, by: 'us', busy: false, was })
  }

  const draft = {
    docketNumber, status: 'pending', clientId, clientName: pickup.client, pickupId: pickup.id,
    consignee: { name: consigneeName, address: consigneeAddress, city: consigneeCity, pincode: consigneePincode },
    awbCount: totalBoxes, totalWeightKg: enteredActual,
    createdAt: generated ? 'Just now' : 'Draft — not yet generated',
    mode, ewayBillNo: ewayStatus === 'manual' ? '' : ewayBillNo,
    printPricing: pricingAllowed && printPricing, chargesApplied: chargesOn, clientCode: clientCode.trim() || undefined,
    ewayExemptReason: ewayStatus === 'manual' ? ewayNeed.reason ?? '' : '',
    ewayUnverified: ewayStatus === 'unverified',
    vehicleNo, transporterGstin: OUR_GSTIN,
    paymentTerm, gstPayableBy, podType, pricing,
    consignor: { ...pickup.consignor, name: consignorName, address: consignorAddress, city: consignorCity, pincode: consignorPincode },
    consigneeGstin, invoiceNo, invoiceDate, invoiceValue: Number(invoiceValue) || 0, insuredValue: Number(insuredValue || (showInsurance || policyNo ? invoiceValue : 0)) || 0, // blank = the invoice value shown as the watermark
    goodsDescription, hsnCode, handling, contentType, contentDescription, hazardClass, unNumber, isOda, appointment,
    riskCover, policyNo, packageRows, volumetricWeightKg: volKg,
    documents: { declaration: true },
  }

  function handleCreate() {
    // Editing keeps the docket's own number; a new docket gets the next one for its mode.
    const number = editing && pickup.dockets?.[slot]?.docketNumber ? pickup.dockets[slot].docketNumber : allocateDocketNumber(mode)
    const docket = { ...draft, docketNumber: number, createdAt: 'Just now', generated: true, _form: { ...saved } } // _form lets Edit reopen every step as filled
    saveFieldDetails(pickup.id, {
      consignee: { company: consigneeName.trim(), name: consigneeName.trim(), phone: '', address: consigneeAddress.trim(), pincode: consigneePincode.trim(), city: consigneeCity.trim() },
      actualWeightKg, volumetricWeightKg: volKg, packagesCount, docketNumber: number, docket,
    }, slot)
    clearDraft(dKey)
    setGenerated(docket)
    setPreviewing(false)
    setStep(0)
  }

  async function handleShare() {
    const d = generated ?? draft
    const text = `Docket ${fmtDocket(d.docketNumber)} · ${pickup.client} → ${d.consignee.name}, ${d.consignee.city} · ${d.awbCount} pkg · ${d.totalWeightKg} kg`
    try {
      if (navigator.share) await navigator.share({ title: 'LetsTransport docket', text })
      else { await navigator.clipboard.writeText(text); setShareNote('Details copied') }
    } catch { setShareNote('') }
    setTimeout(() => setShareNote(''), 2200)
  }

  // ---- Preview (full screen) --------------------------------------------------------------------
  if (previewing) {
    const pvTotal = docketSlots(pickup).length
    const pvOngoing = Math.min(pvTotal, docketSlots(pickup).filter((sl) => sl.done || sl.failed).length + 1)
    return (
      <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
        <div className="no-scrollbar flex-1 overflow-y-auto">
          <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-9 pt-4">
            <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
            <div className="relative flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-[24px] font-extrabold leading-tight tracking-tight">Preview</h1>
                <p className="truncate text-[13px] font-medium text-slate-500">{pickup.id} · {pickup.client}</p>
              </div>
              {slot !== null && <span className="shrink-0 self-start rounded-full bg-white px-2.5 py-1 text-[11.5px] font-extrabold tabular-nums shadow-soft ring-1 ring-slate-200/70">{pvOngoing}/{pvTotal} <span className="font-semibold text-slate-500">docket</span></span>}
            </div>
            <div className="relative mt-3 flex items-center rounded-2xl bg-white px-4 py-2 shadow-soft ring-1 ring-slate-200/70">
              <span className="w-[72px] shrink-0 text-[13px] font-bold uppercase tracking-wider text-brand-orange-dark">{mode ? MODE_LABEL[mode] : ''}</span>
              <p className="flex-1 text-right text-[34px] font-extrabold leading-[37px] tracking-tight tabular-nums text-brand-navy">{fmtDocket(docketNumber)}</p>
            </div>
          </div>
          <div className="relative -mt-5 rounded-t-[28px] bg-white px-5 pb-6 pt-5">
            <SheetViewer docket={draft} />
          </div>
        </div>
        <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
          <button type="button" onClick={() => setPreviewing(false)} className="flex h-14 w-full items-center justify-center rounded-2xl bg-white text-[17px] font-bold text-slate-900 ring-1 ring-slate-300 transition active:scale-[.98] active:bg-slate-50">Exit preview</button>
        </div>
      </div>
    )
  }

  // ---- Created ------------------------------------------------------------------------------------
  if (generated) {
    const raised = (pickup.dockets || []).map((d, index) => d && { ...d, index }).filter(Boolean)
    const expectedN = Math.max(pickup.bookedConsignees?.length || 1, raised.length)
    const finish = () => { finishDockets(pickup.id); navigate(`/pickup/${pickup.id}/print-labels`, { replace: true }) }
    return (
      <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
        <div className="no-scrollbar flex-1 overflow-y-auto">
          <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-9 pt-4">
            <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
            <div className="relative flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_10px_24px_-8px_rgba(16,185,129,0.7)]"><Icon name="check" className="h-6 w-6" strokeWidth={3} /></span>
              <div className="min-w-0">
                <h1 className="text-[24px] font-extrabold leading-tight tracking-tight">{editing ? 'Docket updated' : 'Docket created'}</h1>
                <p className="truncate text-[13px] font-medium text-slate-500">{pickup.id} · {pickup.client}</p>
              </div>
            </div>
            <div className="relative mt-4 flex items-center rounded-2xl bg-white px-4 py-2 shadow-soft ring-1 ring-slate-200/70">
              <span className="w-[72px] shrink-0 text-[13px] font-bold uppercase tracking-wider text-brand-orange-dark">{MODE_LABEL[generated.mode]}</span>
              <p className="flex-1 text-right text-[34px] font-extrabold leading-[37px] tracking-tight tabular-nums text-brand-navy">{fmtDocket(generated.docketNumber)}</p>
            </div>
          </div>
          <div className="relative -mt-5 space-y-4 rounded-t-[28px] bg-white px-5 pb-6 pt-5">
            <div className="space-y-3 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-[16px] font-extrabold tracking-tight text-emerald-900">Raised {raised.length}{expectedN > raised.length ? ` of ${expectedN} expected` : ''}</p>
              <div className="divide-y divide-emerald-100 rounded-2xl bg-white ring-1 ring-emerald-100">
                {raised.map((d, i) => (
                  <button key={i} type="button" onClick={() => navigate(`/pickup/${pickup.id}/docket/${d.index}`, { replace: true })} className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left active:bg-slate-50">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-extrabold tabular-nums">{fmtDocket(d.docketNumber)}</span>
                      <span className="block truncate text-[12.5px] text-slate-500">{(d.consignee?.name || '').split(',')[0]}</span>
                    </span>
                    <Icon name="chevronRight" className="h-4 w-4 shrink-0 text-slate-300" strokeWidth={2.4} />
                  </button>
                ))}
              </div>
              <p className="text-[14px] font-semibold text-emerald-900">All dockets done for {pickup.id} · {pickup.client}?</p>
              <div className="flex gap-2.5">
                <button type="button" onClick={() => navigate(`/pickup/${pickup.id}/dockets`, { replace: true })} className="h-12 flex-1 rounded-xl bg-white text-[14.5px] font-bold text-brand-navy ring-1 ring-slate-300 transition active:scale-[.98]">Add e-way bill</button>
                <button type="button" onClick={() => (raised.length < expectedN ? setDoneAsk(true) : finish())} className="h-12 flex-1 rounded-xl bg-emerald-600 text-[14.5px] font-bold text-white transition active:scale-[.98]">Mark all done</button>
              </div>
            </div>
            <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft">
              <h3 className="text-[17px] font-extrabold tracking-tight">Start Labelling</h3>
              <p className="text-[13.5px] text-slate-500">Print labels or use pre-printed ones for the boxes.</p>
              <button type="button" onClick={finish} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]">Start Labelling<Icon name="chevronRight" className="h-5 w-5" /></button>
            </div>
          </div>
        </div>
        {doneAsk && (
          <div className="absolute inset-0 z-30 flex items-end bg-slate-900/40" onClick={() => setDoneAsk(false)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full rounded-t-3xl bg-white px-5 pb-8 pt-5 text-brand-navy">
              <h3 className="text-[19px] font-extrabold tracking-tight">Mark all done?</h3>
              <p className="mt-1.5 text-[14.5px] leading-snug text-slate-500">{expectedN - raised.length} expected {expectedN - raised.length === 1 ? 'docket is' : 'dockets are'} not raised yet.</p>
              <div className="mt-5 flex gap-2.5">
                <button type="button" onClick={() => setDoneAsk(false)} className="h-14 flex-1 rounded-2xl bg-slate-100 text-[16px] font-bold text-brand-navy active:bg-slate-200">Not yet</button>
                <button type="button" onClick={finish} className="h-14 flex-1 rounded-2xl bg-brand-orange text-[16px] font-bold text-white active:scale-[.98]">Mark all done</button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ---- Wizard -------------------------------------------------------------------------------------
  const partBShown = !!vehicleNo || !!partB.vehicleNo ? (partB.by === 'us' || !sameVehicle(partB.vehicleNo, vehicleNo)) : true
  // Parties unlock once the e-way bill is fetched (or unverified), or the consignor declares none is required.
  const partiesOpen = ewayStatus === 'done' || ewayStatus === 'unverified' || (ewayStatus === 'manual' && ewayDeclared)
  const consigneeSource = ewayStatus === 'done' && normText(consigneeName.split(',')[0]) === normText((ewayData?.consignee?.name || '').split(',')[0]) ? 'e-way bill' : ''
  const booked = pickup.bookedConsignees || []
  const consigneeMismatch = !!consigneeSource && booked.length > 0 && !booked.some((b) => normText(b.split(',')[0]) === normText(consigneeName.split(',')[0]))
  const STEPS = ['E-way Bill', 'Goods', 'Terms']
  const goodsOk = !!actualWeightKg && !!packagesCount && packageRows.every((r) => r.boxId)
  // Everything the docket needs before it can be reviewed — each item jumps to the step that fixes it.
  const missing = [
    !mode && { label: 'Mode', step: 0 },
    !ewayReady && { label: 'E-way bill', step: 0 },
    !consigneeName.trim() && { label: 'Consignee', step: 0 },
    !goodsOk && { label: 'Weight & boxes', step: 1 },
  ].filter(Boolean)
  const stepDone = [!!mode && ewayReady && !!consigneeName.trim(), goodsOk, false]
  const last = step === STEPS.length - 1
  // Forward only once the steps before are complete; going back is always free.
  const canGo = (i) => i <= step || stepDone.slice(0, i).every(Boolean)
  const card = 'space-y-3.5 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft'
  const miniHd = 'text-[12px] font-extrabold uppercase tracking-wider text-brand-orange-dark'

  function ewayRows() {
    const d = ewayData
    return [
      ['E-way bill no.', d.ewayBillNo || ewayBillNo],
      ['Generated on', d.generatedOn],
      ['Valid until', d.validUntil],
      ['Distance', d.distanceKm != null ? `${d.distanceKm} km` : ''],
      ['From (consignor)', [consignorName, consignorCity, consignorPincode].filter(Boolean).join(', ')],
      ['To (consignee)', [d.consignee?.name, d.consignee?.city, d.consignee?.pincode].filter(Boolean).join(', ')],
      ['Consignee GSTIN', d.consignee?.gstin || 'URP'],
      ['Invoice', [d.invoiceNo, d.invoiceDate].filter(Boolean).join(' · ')],
      ['Invoice value', d.invoiceValue != null ? rs(d.invoiceValue) : ''],
      ['Goods', d.goods?.description],
      ['HSN', d.goods?.hsn],
      ['Quantity', d.goods?.quantity],
      ['Vehicle (Part B)', partB.vehicleNo || vehicleNo],
      ['Transporter GSTIN', OUR_GSTIN],
    ].filter(([, v]) => v !== '' && v != null)
  }
  function downloadEway() {
    const rows = ewayRows().map(([k, v]) => `<tr><td style="padding:6px 12px;color:#64748b">${k}</td><td style="padding:6px 12px;font-weight:600">${v}</td></tr>`).join('')
    const html = `<!doctype html><meta charset="utf-8"><title>E-way bill ${ewayData.ewayBillNo || ewayBillNo}</title><body style="font-family:system-ui;max-width:560px;margin:24px auto"><h2>E-way bill</h2><table style="border-collapse:collapse;width:100%">${rows}</table></body>`
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
    a.download = `eway-bill-${ewayData.ewayBillNo || ewayBillNo}.html`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const ewayBlock = ewayStatus !== 'manual' ? (
    <div className="space-y-3">
      <div className="relative">
        <input
          className={`${INP} pr-[92px] font-semibold tabular-nums tracking-wide`} inputMode="numeric" value={ewayBillNo} placeholder="Enter 12-digit number" aria-label="E-way bill number"
          onChange={(e) => { setEwayBillNo(e.target.value.replace(/\D/g, '').slice(0, 12)); setEwayStatus('idle'); setEwayError(''); restoreFromPickup() }}
        />
        <button
          type="button" disabled={!isPlausibleEwayBillNumber(ewayBillNo) || ewayStatus === 'loading'} onClick={() => handleFetch()}
          className="absolute right-1.5 top-1.5 h-9 rounded-xl bg-brand-orange px-4 text-[14px] font-bold text-white transition active:scale-95 disabled:bg-slate-100 disabled:text-slate-400"
        >{ewayStatus === 'loading' ? 'Fetching…' : 'Fetch'}</button>
      </div>
      {ewayStatus !== 'generate' && ewayStatus !== 'done' && (
        <button type="button" onClick={() => setGenSoon(true)} className="-mt-2 flex items-center gap-0.5 py-0.5 text-[12.5px] font-semibold text-brand-orange-dark">
          Don’t have one? Generate for the consignor<Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.4} />
        </button>
      )}
      {ewayStatus === 'generate' && (
        <EwayGenerateForm
          initial={{ invoiceNo, invoiceDate, hsn: hsnCode, invoiceValue, consigneeName, consigneeGstin, consigneeCity, consigneePincode, goodsDescription, quantity: packagesCount || '' }}
          onGenerated={(r) => { setEwayBillNo(r.ewayBillNo); applyEwayResult(r) }}
          onCancel={() => setEwayStatus('idle')}
        />
      )}
      {ewayStatus === 'notAssigned' && (
        <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <p className="flex items-start gap-2 text-[13px] font-medium text-amber-900"><Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" /><span>{ewayError}</span></p>
          {[
            { n: 1, title: 'Ask the consignor to assign us', body: <>Add LetsTransport as transporter: <span className="font-semibold tabular-nums text-slate-800">{OUR_GSTIN}</span></>, action: 'Fetch again', onClick: handleFetch },
            { n: 2, title: 'Enter details manually', body: 'Docket is tagged “e-way bill not verified”.', action: 'Continue unverified', onClick: () => setEwayStatus('unverified') },
            { n: 3, title: 'Generate a new bill', body: 'Raise a fresh bill under our GSTIN.', action: 'Generate', onClick: () => { setEwayStatus('generate'); setEwayBillNo(''); restoreFromPickup() } },
          ].map((o) => (
            <div key={o.n} className="flex items-center gap-3 rounded-xl border border-amber-200/80 bg-white p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">{o.n}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-tight text-slate-900">{o.title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{o.body}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={o.onClick}>{o.action}</Button>
            </div>
          ))}
        </div>
      )}
      {ewayStatus === 'unverified' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <p><span className="font-semibold">E-way bill {ewayBillNo} — not verified.</span> Enter invoice, consignee and goods details in the next steps.</p>
          <button type="button" onClick={() => setEwayStatus('notAssigned')} className="mt-1 min-h-8 font-semibold text-brand-orange-dark">Back to options</button>
        </div>
      )}
      {ewayStatus === 'error' && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{ewayError}</p>}
      {ewayStatus === 'done' && ewayData && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2">
            <Icon name="checkCircle" className="h-5 w-5 shrink-0 text-emerald-600" />
            <p className="min-w-0 self-center text-[14px] font-bold text-emerald-800">{ewayData.generatedBy ? 'Generated' : 'Fetched'} successfully</p>
            <button type="button" onClick={() => setEwayViewOpen(true)} className="ml-auto shrink-0 self-center rounded-full bg-white px-3 py-1.5 text-[12.5px] font-bold text-emerald-700 ring-1 ring-emerald-200 transition active:scale-95">View</button>
          </div>
        </div>
      )}
    </div>
  ) : (
    <div className="space-y-3">
      {ewayNeed.state !== 'pending' && <p className={`rounded-lg px-3 py-2 text-[13px] font-medium ${ewayNeed.state === 'ok' ? 'bg-emerald-100 text-emerald-800' : ewayNeed.state === 'required' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}>
        {ewayNeed.state === 'ok' ? `✓ Not required · ${ewayNeed.reason}` : ewayNeed.state === 'required' ? `Required · ${ewayNeed.msg}` : ewayNeed.msg}
      </p>}
      {ewayNeed.note && <p className="text-xs text-amber-700">{ewayNeed.note}</p>}
      <div className="grid grid-cols-3 gap-2">
        <Input label="Value (₹)" type="number" inputMode="decimal" min="0" value={invoiceValue} onChange={(e) => setInvoiceValue(e.target.value)} placeholder="0" />
        <Input
          label="HSN" inputMode="numeric" placeholder="3304" value={hsnCode}
          hint={hsnCode ? (exemptGoodsFor(hsnCode) ? 'Exempt' : '') : undefined}
          onChange={(e) => {
            const code = e.target.value.replace(/\D/g, '').slice(0, 8)
            setHsnCode(code)
            const hit = goodsByHsn(code)
            if (hit && (!goodsDescription.trim() || goodsByHsn(hsnCode)?.name === goodsDescription)) setGoodsDescription(hit.name)
          }}
        />
        <Select label="Job-work?" value={ewayMandatorySpecial} onChange={(e) => setEwayMandatorySpecial(e.target.value)}>
          <option value="">Select</option>
          <option value="none">No</option>
          <option value="jobwork">Job-work</option>
          <option value="handicraft">Handicraft</option>
        </Select>
      </div>
      <label className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-[13px] font-medium ${ewayDeclared ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-700'}`}>
        <input type="checkbox" checked={ewayDeclared} onChange={(e) => setEwayDeclared(e.target.checked)} className="mt-0.5 h-5 w-5 rounded accent-emerald-600" />
        Consignor declares no e-way bill is required.
      </label>
    </div>
  )

  const multi = slot !== null
  const total = docketSlots(pickup).length
  const ongoing = editing && slot !== null ? slot + 1 : Math.min(total, docketSlots(pickup).filter((sl) => sl.done || sl.failed).length + 1) // the docket being worked on now
  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div ref={scrollRef} className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-11 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center gap-3">
            <button type="button" onClick={() => (step > 0 ? setStep(step - 1) : navigate(multi ? `/pickup/${pickup.id}/dockets` : -1))} aria-label="Back" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[24px] font-extrabold leading-tight tracking-tight">Create docket</h1>
              <p className="truncate text-[13px] font-medium text-slate-500">{pickup.id} · {pickup.client}</p>
            </div>
            {slot !== null && <span className="shrink-0 self-start rounded-full bg-white px-2.5 py-1 text-[11.5px] font-extrabold tabular-nums shadow-soft ring-1 ring-slate-200/70">{ongoing}/{total} <span className="font-semibold text-slate-500">docket</span></span>}
          </div>

          <div className="relative mt-4 grid grid-cols-3 rounded-2xl bg-white/70 p-1 ring-1 ring-orange-100">
            <span className="pointer-events-none absolute bottom-1 left-1 top-1 rounded-xl bg-brand-orange shadow-[0_8px_18px_-8px_rgba(217,79,28,0.7)] transition-transform duration-300 ease-[cubic-bezier(.34,1.3,.64,1)]" style={{ width: 'calc((100% - 8px) / 3)', transform: `translateX(${step * 100}%)` }} />
            {STEPS.map((t, i) => (
              <button key={t} type="button" onClick={() => canGo(i) && setStep(i)} className={`relative z-10 flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-1 text-[12.5px] font-bold transition-colors ${step === i ? 'text-white' : canGo(i) ? 'text-slate-500' : 'text-slate-300'}`}>
                <span className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full text-[10.5px] transition-colors ${stepDone[i] ? 'bg-emerald-500 text-white' : step === i ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-500'}`}>{stepDone[i] ? <Icon name="check" className="h-3 w-3" strokeWidth={3.2} /> : i + 1}</span>
                <span className="truncate">{t}</span>
              </button>
            ))}
          </div>
          <div className="relative mt-3 flex items-center rounded-2xl bg-white px-4 py-2 shadow-soft ring-1 ring-slate-200/70">
            <span className="w-[72px] shrink-0 text-[13px] font-bold uppercase tracking-wider text-brand-orange-dark">{mode ? MODE_LABEL[mode] : ''}</span>
            <p className={`flex-1 text-right text-[34px] font-extrabold leading-[37px] tracking-tight tabular-nums ${docketNumber ? 'text-brand-navy' : 'text-slate-300'}`}>{docketNumber ? fmtDocket(docketNumber) : '--- ---- ---'}</p>
          </div>
        </div>

      <div className="relative -mt-5 space-y-3.5 rounded-t-[28px] bg-white px-5 pb-8 pt-5">
        {step === 0 && (
          <>
            <div className={card}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-[17px] font-extrabold tracking-tight">E-way bill</h3>
                  <button type="button" onClick={() => setEwayInfoOpen(true)} className="flex h-7 w-7 items-center justify-center text-slate-400" aria-label="E-way bill cases"><Icon name="info" className="h-[18px] w-[18px]" /></button>
                </div>
                {ewayStatus !== 'done' && ewayStatus !== 'generate' && (
                  <button type="button" onClick={() => {
                    if (ewayStatus === 'manual') { setEwayStatus('idle'); setEwayMandatorySpecial(''); setEwayDeclared(false) }
                    else { restoreFromPickup(); setEwayStatus('manual'); setEwayError('') }
                  }} className="shrink-0 whitespace-nowrap text-right text-[11px] font-semibold text-red-600 underline underline-offset-2">{ewayStatus === 'manual' ? 'Click to enter an e-way bill' : 'Click if e-way bill not required'}</button>
                )}
              </div>
              {ewayBlock}
            </div>

            {partiesOpen && (
              <div className="flex items-center gap-3">
                <h3 className="shrink-0 text-[17px] font-extrabold tracking-tight">Mode</h3>
                <ModeSlider value={mode} onChange={setMode} disabled={editing} />
              </div>
            )}
            <div {...(!(partiesOpen && mode) ? { inert: '' } : {})} className={`space-y-3.5 transition-opacity ${partiesOpen && mode ? '' : 'pointer-events-none select-none opacity-40'}`}>
            <div className="space-y-2 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft">
              <BlockHead icon="user" title="Consignor" right={<span className="text-[12px] font-semibold text-slate-400">pickup from</span>} />
              <div className="min-w-0">
                <p className="text-[15px] font-bold leading-snug text-slate-800">{consignorName}</p>
                <p className="text-[13px] leading-snug text-slate-500">{[consignorAddress, consignorCity, consignorPincode].filter(Boolean).join(', ')}</p>
              </div>
            </div>
            <div onClick={() => { if (!consigneeChange && !consigneeSource) setConsigneeChange(true) }} className={`${card} !space-y-2 ${!consigneeChange && !consigneeSource ? 'cursor-pointer active:bg-slate-50' : ''}`}>
              <BlockHead icon="users" title="Consignee" right={consigneeSource ? <span className="text-[12px] font-semibold text-brand-orange-dark">from {consigneeSource}</span> : (!consigneeChange && !consigneeSource) ? <Icon name="search" className="h-[18px] w-[18px] text-slate-400" strokeWidth={2.2} /> : undefined} />
              {consigneeName && !consigneeChange ? (
                <div className="min-w-0">
                  <p className="text-[15px] font-bold leading-snug text-slate-800">{consigneeName.split(',')[0]}</p>
                  <p className="text-[13px] leading-snug text-slate-500">{[consigneeAddress, consigneeCity || consigneeName.split(',').slice(1).join(',').trim(), ewayData?.consignee?.state, consigneePincode].filter(Boolean).join(', ')}</p>
                  {consigneeGstin && <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-slate-400">GSTIN {consigneeGstin}</p>}
                </div>
              ) : (
                <PartyPicker autoOpen={consigneeChange} value={consigneeName} onPick={(c) => { setConsigneeName(c.name); setConsigneeAddress(c.address ?? ''); setConsigneeCity(c.city ?? ''); setConsigneePincode(c.pincode ?? ''); setConsigneePicked(true); setConsigneeChange(false) }} />
              )}
              {consigneeMismatch && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">This consignee is not on the booking. E-way bill values have been used.</p>}
              {isOda && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700">Pincode {consigneePincode} is an out-of-delivery area — ODA charge applies.</p>}
            </div>
            </div>
          </>
        )}


        {step === 1 && (
          <>
            {ewayStatus === 'done' ? (
              <div className={`${card} !space-y-2.5`}>
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Invoice <Icon name="checkCircle" className="h-3.5 w-3.5 text-emerald-500" strokeWidth={2.4} /></p>
                    <p className="truncate text-[22px] font-extrabold leading-tight tracking-tight">{invoiceNo || '—'}</p>
                  </div>
                  {invoiceDate && <span className="shrink-0 pb-0.5 text-[12.5px] font-semibold text-slate-500">{new Date(invoiceDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>}
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-4 border-t border-slate-100 pt-2.5">
                  {[['Content', goodsDescription], ['HSN', hsnCode], ['Value', invoiceValue ? rs(invoiceValue) : '']].map(([k, v]) => (
                    <div key={k} className="min-w-0">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">{k}</p>
                      <p className="truncate whitespace-nowrap text-[13.5px] font-bold leading-snug tabular-nums">{v || '—'}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className={`${card} !space-y-2.5`}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[17px] font-extrabold tracking-tight">Invoice</h3>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Input label="Invoice no." value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} placeholder="INV/26-27/001" />
                  <Input label="Date" type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
                  {ewayStatus !== 'manual' && <Input label="Value incl. GST (₹)" type="number" inputMode="decimal" min="0" value={invoiceValue} onChange={(e) => setInvoiceValue(e.target.value)} placeholder="0" />}
                  {ewayStatus !== 'manual' && (
                    <Input
                      label="HSN" inputMode="numeric" placeholder="3304" value={hsnCode}
                      onChange={(e) => {
                        const code = e.target.value.replace(/\D/g, '').slice(0, 8)
                        setHsnCode(code)
                        const hit = goodsByHsn(code)
                        if (hit && (!goodsDescription.trim() || goodsByHsn(hsnCode)?.name === goodsDescription)) setGoodsDescription(hit.name)
                      }}
                    />
                  )}
                </div>
                <Fld label="Goods" hint="pick to fill HSN">
                  <GoodsPicker value={goodsDescription} onChange={setGoodsDescription} onPick={(g) => { setGoodsDescription(g.name); setHsnCode(g.hsn) }} />
                </Fld>
              </div>
            )}
            <div className={`${card} !space-y-3`}>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Goods details</p>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block rounded-2xl bg-slate-50 px-3.5 py-2 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-orange">
                    <span className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Packages *</span>
                    <input type="number" inputMode="numeric" min="1" value={packagesCount} onChange={(e) => setPackagesCount(e.target.value)} className="w-full bg-transparent text-[26px] font-extrabold leading-tight tabular-nums outline-none placeholder:text-slate-300" />
                  </label>
                  {ewayData?.goods?.quantity != null && <p className="mt-1 px-1 text-[11px] text-slate-400">E-way bill: {ewayData.goods.quantity} pcs</p>}
                </div>
                <div>
                  <label className="block rounded-2xl bg-slate-50 px-3.5 py-2 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-orange">
                    <span className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Weight (kg) *</span>
                    <input type="number" inputMode="decimal" min="0" value={actualWeightKg} onChange={(e) => setActualWeightKg(e.target.value)} className="w-full bg-transparent text-[26px] font-extrabold leading-tight tabular-nums outline-none placeholder:text-slate-300" />
                  </label>
                </div>
              </div>
              <BoxSizeRows rows={packageRows} setRows={setPackageRows} totalBoxes={totalBoxes} cftToKg={cftToKg} />
              {goodsOk && packageRows.reduce((n, r) => n + (Number(r.qty) || 0), 0) === totalBoxes && chargeableWeight > 0 && (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-navy px-4 py-2.5 text-white">
                  <p className="text-[11.5px] text-white/65">Chargeable · min {MIN_CHARGEABLE_KG} · actual {enteredActual} · vol {volKg.toFixed(1)}</p>
                  <p className="text-[20px] font-extrabold tabular-nums leading-none">{chargeableWeight.toFixed(1)}<span className="ml-1 text-[12px] font-medium text-white/70">kg</span></p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <Select label="Content type" value={contentType} onChange={(e) => setContentType(e.target.value)}>
                  <option value="">Select</option>
                  {CONTENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
                <Input label="Description" value={contentDescription} onChange={(e) => setContentDescription(e.target.value)} placeholder="e.g. Cosmetics" />
              </div>
              <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                <span className="mr-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Handling</span>
                {['Fragile', 'Hazardous'].map((f) => {
                  const on = handling.includes(f)
                  return <button key={f} type="button" onClick={() => setHandling((h) => (on ? h.filter((x) => x !== f) : [...h, f]))} className={`h-8 rounded-full px-3.5 text-[13px] font-bold ring-1 transition active:scale-95 ${on ? 'bg-orange-50 text-brand-orange-dark ring-brand-orange' : 'bg-white text-slate-500 ring-slate-200'}`}>{f}</button>
                })}
              </div>
              {handling.includes('Hazardous') && (
                <div className="grid grid-cols-2 gap-2.5">
                  <Select label="Hazard class" value={hazardClass} onChange={(e) => setHazardClass(e.target.value)}>
                    <option value="">Select</option>
                    {HAZARD_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </Select>
                  <Input label="UN number" value={unNumber} onChange={(e) => setUnNumber(e.target.value)} placeholder="UN3481" />
                </div>
              )}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className={card}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[17px] font-extrabold tracking-tight">Docket terms</h3>
                <span className="flex items-center gap-3 text-[11.5px] font-semibold text-slate-500"><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-300" />Default</span><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-500" />Changed</span></span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['Payment', paymentTerm, setPaymentTerm, Object.values(PAYMENT_TERM).map((v) => ({ value: v, label: PAYMENT_TERM_LABEL[v] })), cfg.paymentTerm],
                  ['Risk', riskCover, setRiskCover, Object.values(RISK_COVER).map((v) => ({ value: v, label: RISK_COVER_LABEL[v] })), cfg.riskCover],
                  ['Proof of delivery', podType, setPodType, Object.values(POD_TYPE).map((v) => ({ value: v, label: POD_TYPE_LABEL[v] })), cfg.podType],
                  ['GST paid by', gstPayableBy, setGstPayableBy, [{ value: 'consignor', label: 'Consignor' }, { value: 'consignee', label: 'Consignee' }, { value: 'lt', label: 'LT' }], cfg.gstPayableBy],
                ].map(([label, value, set, options, def]) => {
                  const cur = options.find((o) => o.value === value) ?? options[0]
                  const changed = value !== def
                  return (
                    <label key={label} className={`relative block rounded-2xl px-3.5 py-2.5 text-left transition ${'bg-slate-50 ring-1 ring-slate-200'}`}>
                      <span className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400">{label}<Icon name="chevronDown" className="h-4 w-4" strokeWidth={2.4} /></span>
                      <span className={`mt-0.5 block truncate text-[17px] font-extrabold leading-tight ${changed ? 'text-red-600' : 'text-brand-navy'}`}>{cur.label}</span>
                      <select aria-label={label} value={cur.value} onChange={(e) => (e.target.value !== def && value === def ? setTermAsk({ label, def: options.find((o) => o.value === def)?.label, next: options.find((o) => o.value === e.target.value)?.label, apply: () => set(e.target.value) }) : set(e.target.value))} className="absolute inset-0 h-full w-full cursor-pointer opacity-0">
                        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </label>
                  )
                })}
              </div>
              <div className="border-t border-slate-100 pt-3">
                <Check checked={showInsurance || !!policyNo || !!insuredValue} onChange={(on) => { setShowInsurance(on); if (!on) { setPolicyNo(''); setInsuredValue('') } }}>
                  <span className="text-[14.5px] font-bold text-brand-navy">Shipment has Insurance</span>
                </Check>
                {(showInsurance || !!policyNo || !!insuredValue) && (
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    <Input label="Policy no." value={policyNo} onChange={(e) => setPolicyNo(e.target.value)} placeholder="P/123456" />
                    <Fld label="Amount (₹)">
                      <input className={INP} type="number" inputMode="decimal" min="0" value={insuredValue} onChange={(e) => setInsuredValue(e.target.value)} placeholder={invoiceValue ? String(invoiceValue) : '0'} />
                    </Fld>
                  </div>
                )}
              </div>
            </div>

            {!pricingAllowed ? (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft">
                <h3 className="text-[17px] font-extrabold tracking-tight text-slate-300">Pricing</h3>
                <p className="mt-3 text-[14px] font-semibold text-slate-300">You’re not allowed to see the pricing of this docket</p>
              </div>
            ) : (
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
              <button type="button" onClick={() => setShowCharges((v) => !v)} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left">
                <span>
                  <span className="flex items-center gap-2.5"><span className="text-[17px] font-extrabold tracking-tight">Pricing <span className="text-[12px] font-semibold text-slate-400">incl. GST</span></span></span>
                  <span className="mt-2 block text-[28px] font-extrabold tabular-nums tracking-tight text-slate-900">{rs(pricing.total)}</span>
                </span>
                <span className="flex items-center gap-1 text-[13px] font-semibold text-brand-orange-dark">{showCharges ? 'Hide' : 'Breakup'}<Icon name="chevronDown" className={`h-4 w-4 transition-transform ${showCharges ? 'rotate-180' : ''}`} /></span>
              </button>
              {showCharges && (
                <div className="divide-y divide-slate-100 border-t border-slate-100">
                  {pricing.lines.map((l) => {
                    const auto = { 'Basic freight': true, 'Docket charges': true, Appointment: appointment, ODA: isOda }
                    return (
                      <div key={l.label} className="flex min-h-10 items-center justify-between gap-3 px-4 text-sm">
                        <span className="flex items-center gap-2.5 text-slate-500">
                          {l.key
                            ? <input type="checkbox" aria-label={`Apply ${l.label}`} checked={!!chargesOn[l.key]} onChange={(e) => setChargeOverride((c) => ({ ...c, [l.key]: e.target.checked }))} className="h-5 w-5 rounded border-slate-300 accent-brand-orange" />
                            : <input type="checkbox" aria-label={`${l.label} (automatic)`} checked={!!auto[l.label]} disabled readOnly className="h-5 w-5 rounded border-slate-300 accent-brand-orange" />}
                          {l.label}
                        </span>
                        <span className={`font-medium tabular-nums ${l.value > 0 ? 'text-slate-800' : 'text-slate-300'}`}>{rs(l.value)}</span>
                      </div>
                    )
                  })}
                  <div className="flex min-h-10 items-center justify-between px-4 text-sm"><span className="text-slate-500">Subtotal</span><span className="font-medium tabular-nums">{rs(pricing.subtotal)}</span></div>
                  <div className="flex min-h-10 items-center justify-between px-4 text-sm"><span className="text-slate-500">GST @18%</span><span className="font-medium tabular-nums">{rs(pricing.gst)}</span></div>
                  <div className="px-4 py-1"><Check checked={printPricing} onChange={(on) => (on !== cfg.printPricing ? setTermAsk({ label: 'Print charges on docket', def: cfg.printPricing ? 'On' : 'Off', next: on ? 'On' : 'Off', apply: () => setPrintPricing(on) }) : setPrintPricing(on))}><span className="text-[13px] text-slate-600">Print charges on docket</span></Check></div>
                </div>
              )}
            </div>
            )}
          </>
        )}
      </div>
      </div>

      <div className="shrink-0 space-y-2 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
        <div className="flex gap-2.5">
          {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="h-14 shrink-0 rounded-2xl bg-slate-100 px-5 text-[16px] font-bold text-brand-navy active:bg-slate-200">Back</button>}
          <button type="button" disabled={missing.length > 0} onClick={() => setPreviewing(true)} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-orange-100 text-[17px] font-bold text-brand-orange-dark transition active:scale-[.98] disabled:bg-slate-100 disabled:text-slate-300">Preview</button>
          {last && <button type="button" disabled={missing.length > 0} onClick={handleCreate} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none">Done<Icon name="check" className="h-5 w-5" strokeWidth={2.8} /></button>}
          {!last && <button type="button" disabled={!stepDone[step]} onClick={() => setStep(step + 1)} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none">Next<Icon name="chevronRight" className="h-5 w-5" /></button>}
        </div>
      </div>
      {termAsk && (
        <div className="absolute inset-0 z-30 flex items-end bg-slate-900/40" onClick={() => setTermAsk(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full rounded-t-3xl bg-white px-5 pb-8 pt-5 text-brand-navy">
            <h3 className="text-[19px] font-extrabold tracking-tight">Change {termAsk.label}?</h3>
            <p className="mt-1.5 text-[14.5px] leading-snug text-slate-500">Client configuration says <b className="text-brand-navy">{termAsk.def}</b>. Change to <b className="text-brand-navy">{termAsk.next}</b> for this docket?</p>
            <div className="mt-5 flex gap-2.5">
              <button type="button" onClick={() => setTermAsk(null)} className="h-14 flex-1 rounded-2xl bg-slate-100 text-[16px] font-bold text-brand-navy active:bg-slate-200">Keep {termAsk.def}</button>
              <button type="button" onClick={() => { termAsk.apply(); setTermAsk(null) }} className="h-14 flex-1 rounded-2xl bg-brand-orange text-[16px] font-bold text-white active:scale-[.98]">Change</button>
            </div>
          </div>
        </div>
      )}
      {ewayViewOpen && ewayData && (
        <div className="absolute inset-0 z-30 flex flex-col bg-white pt-[62px] text-brand-navy">
          <div className="flex items-center gap-3 px-5">
            <button type="button" onClick={() => setEwayViewOpen(false)} aria-label="Back" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
            <div className="min-w-0">
              <h2 className="text-[20px] font-extrabold leading-tight tracking-tight">E-way bill</h2>
              <p className="truncate text-[13px] font-semibold tabular-nums text-slate-500">{ewayData.ewayBillNo || ewayBillNo}</p>
            </div>
          </div>
          <div className="no-scrollbar mt-4 flex-1 overflow-y-auto px-5 pb-4">
            <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
              {ewayRows().map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-4 px-4 py-3">
                  <span className="shrink-0 text-[13px] text-slate-500">{k}</span>
                  <span className="text-right text-[14px] font-bold">{String(v)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="shrink-0 border-t border-slate-200 px-5 pb-4 pt-3">
            <button type="button" onClick={downloadEway} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]">Download</button>
          </div>
        </div>
      )}
      {genSoon && (
        <div className="absolute inset-0 z-30 flex flex-col bg-white px-5 pb-6 pt-[70px] text-brand-navy">
          <button type="button" onClick={() => setGenSoon(false)} aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-orange-50 text-brand-orange"><Icon name="tag" className="h-9 w-9" strokeWidth={1.8} /></span>
            <h2 className="mt-5 text-[26px] font-extrabold tracking-tight">Coming soon</h2>
            <p className="mt-1.5 max-w-[260px] text-[14.5px] text-slate-500">Generate e-way bill for the consignor.</p>
          </div>
          <button type="button" onClick={() => setGenSoon(false)} className="h-14 w-full rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] active:scale-[.98]">Back to docket</button>
        </div>
      )}
      {ewayInfoOpen && <EwayInfoSheet onClose={() => setEwayInfoOpen(false)} />}
    </div>
  )
}
