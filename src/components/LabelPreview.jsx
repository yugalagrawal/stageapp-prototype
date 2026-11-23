import { useState } from 'react'
import { labelHtml, LABEL_CSS, LABEL_SIZE } from './labelKit'
import { fmtDocket } from '../data/docketKit'

// Real shipping-label art (design-docs/Labels_Design.html) scaled into the phone screen.
//   kind 'site'  = printed at the pickup point / office · kind 'stock' = pre-printed sticker, filled by hand.

const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
// Demo hub code from a city name (real hub codes come from the network master).
const hub = (city) => ((city || '').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3) + 'B1').slice(0, 5)

// Package number: a 12-digit unique number per parcel, not derived from the docket number (demo values here).
const pack12 = (family, i) => { const d = `50${String(family || '0').padStart(7, '0').slice(-7)}${String(i).padStart(3, '0')}`; return `${d.slice(0, 4)} ${d.slice(4, 8)} ${d.slice(8)}` }

export function labelData({ pickup, dk, family, packNo = 1, packTotal = 1 }) {
  const num = String(dk?.docketNumber || pickup?.docketNumber || '1004587208').replace(/\D/g, '').padStart(10, '0').slice(0, 10)
  const consigneeFull = dk?.consignee?.name || pickup?.consignee?.name || 'Consignee'
  const consignee = consigneeFull.split(',')[0].trim()
  const city = dk?.consignee?.city || consigneeFull.split(',').slice(1).join(',').trim() || pickup?.city
  const now = new Date()
  const dd = String(now.getDate()).padStart(2, '0')
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const yy = String(now.getFullYear()).slice(-2)
  const pin = dk?.consignee?.pincode
  const csgLine = `CSG${num.slice(-5)}-${consignee.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)}${pin ? `-${pin}` : ''}`
  return {
    docket: num, docketFmt: fmtDocket(num),
    packNo: String(packNo), packTotal: String(packTotal),
    mode: dk?.docket?.mode || 'surface',
    date: [dd, mm, yy], dateText: `${dd}-${MON[now.getMonth()]}-${yy}`,
    from: hub(pickup?.city), thru: 'HWRT1', to: city && hub(city) !== hub(pickup?.city) ? hub(city) : 'DDNB1', // demo hub codes
    csg: consignee, csgLine,
    serial: pack12(family || num.slice(0, 7), packNo),
    seriesFrom: pack12(family || num.slice(0, 7), 1), seriesTo: pack12(family || num.slice(0, 7), packTotal),
  }
}

export default function LabelPreview({ kind, form, data, width }) {
  const { w, h } = LABEL_SIZE[form]
  const s = width / w
  return (
    <div className={`lp ${kind === 'stock' ? 'filled' : ''} pointer-events-none select-none`} style={{ width, height: h * s }}>
      <style>{LABEL_CSS}</style>
      <div style={{ width: w, height: h, transform: `scale(${s})`, transformOrigin: 'top left' }} dangerouslySetInnerHTML={{ __html: labelHtml({ kind, form, data }) }} />
    </div>
  )
}

// Box | Pouch switch + the label, the way it is shown on the Labels screens.
export function LabelShowcase({ kind, data, count }) {
  const [form, setForm] = useState('box')
  const note = form === 'box' ? 'Sticks on the box' : 'One for the documents'
  const shown = form === 'pouch' ? 1 : count
  return (
    <div style={{ animation: 'scan-rise .45s ease-out both' }}>
      <div className="mx-auto flex w-[210px] rounded-2xl bg-slate-100 p-1 text-[14px] font-bold">
        {[['box', 'Box'], ['pouch', 'Pouch']].map(([k, label]) => (
          <button key={k} type="button" onClick={() => setForm(k)} className={`h-10 flex-1 rounded-xl transition ${form === k ? 'bg-[#FDEBDD] text-[#C2410C]' : 'text-slate-500'}`}>{label}</button>
        ))}
      </div>
      <div className="relative mx-auto mt-4 flex w-full justify-center">
        <div className="relative rounded-md bg-white shadow-[0_14px_30px_-14px_rgba(15,23,42,.35)] ring-1 ring-slate-200">
          <LabelPreview kind={kind} form={form} data={data} width={form === 'box' ? 372 : 250} />
        {shown > 1 && <span className="absolute -right-3 -top-4 flex h-9 min-w-9 items-center justify-center rounded-full bg-brand-orange px-2.5 text-[16px] font-extrabold tabular-nums text-white shadow-[0_8px_18px_-6px_rgba(249,115,22,.7)]">×{shown}</span>}
        </div>
      </div>
      <p className="mt-3 text-center text-[13px] font-medium text-slate-500">{note}</p>
    </div>
  )
}
