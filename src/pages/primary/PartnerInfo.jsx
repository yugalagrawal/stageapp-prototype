import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPartner } from '../../data/session'
import Icon from '../../components/Icon'
import KycDoc from './KycDoc'
import { AREAS, totalPincodes } from './partnerData'

// Partner Info — what was captured at partner onboarding: services, areas, vehicles, contract.
// Placeholder values until the onboarding data is connected.
const SERVICES = [
  { icon: 'box', label: 'Pickups' },
  { icon: 'truck', label: 'Deliveries' },
  { icon: 'route', label: 'Long Haul' },
]
// Partner pricing as set at onboarding (Partner Onboarding > Pricing). One or more pricing types per
// service, using the same names/units: Per KGs, Per Docket, Per Box, % of Freight Revenue,
// % of Invoice Value, Per Trip, Per Km, Monthly fixed, and "Fixed + <basis>" (fixed ₹/month covers
// up to N of the basis, only the excess earns the rate). Service names map to the console's
// FirstMile - Pickup, LastMile - Delivery and MidMile (= Long Haul). Rates are placeholders.
const PRICING = {
  pickups: [
    { type: 'Per Docket', group: 'Variable', lines: ['₹ 35 / Docket'] },
  ],
  deliveries: [
    { type: 'Per KGs', group: 'Variable', lines: ['₹ 4.5 / Kg'] },
    { type: 'Fixed + Per KGs', group: 'Monthly fixed + rate after cover', lines: ['₹ 40,000 / month', 'Covers up to 8,000 Kg', 'Then ₹ 3.5 / Kg'], tollParking: true },
  ],
  longhaul: [
    { type: 'Per Km', group: 'Variable', lines: ['₹ 18 / Km'], tollParking: true },
  ],
}
const CONTRACT = [
  ['Contract no.', 'LT-PTR-2025-0412'],
  ['Status', 'Active'],
  ['Start date', '01 Apr 2025'],
  ['Valid till', '31 Mar 2027'],
  ['Payment cycle', 'Weekly · every Friday'],
  ['Payout terms', '7 days after delivery'],
]

function Section({ title, right, children }) {
  return (
    <section className="mt-7">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[20px] font-extrabold tracking-tight">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  )
}

export default function PartnerInfo() {
  const navigate = useNavigate()
  const me = getPartner()
  const [areaTab, setAreaTab] = useState('pickups')
  const [priceTab, setPriceTab] = useState('pickups')
  const [doc, setDoc] = useState(null)
  const group = AREAS.find((g) => g.key === areaTab)
  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-10 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <button onClick={() => navigate(-1)} aria-label="Back" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <h1 className="relative mt-4 text-[28px] font-extrabold leading-tight tracking-tight">Partner Info</h1>
          <p className="relative text-[13.5px] font-medium text-slate-500">{me?.org}</p>
        </div>

        <div className="relative -mt-6 rounded-t-[32px] bg-white px-5 pb-10 pt-1">
          <Section
            title="Services"
            right={<button onClick={() => navigate('/drivers')} className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-orange-50 px-3 py-2 text-[12.5px] font-bold text-brand-orange-dark transition active:scale-95 active:bg-orange-100"><Icon name="driver" className="h-4 w-4 shrink-0" strokeWidth={2} />Partner Driver & Vehicles</button>}
          >
            <div className="flex gap-2.5">
              {SERVICES.map((s) => (
                <div key={s.label} className="flex flex-1 flex-col items-center gap-2 rounded-3xl border border-slate-200/80 bg-white py-4 shadow-soft">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name={s.icon} className="h-5 w-5" strokeWidth={2} /></span>
                  <span className="text-[13.5px] font-bold">{s.label}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section
            title="Service areas"
            right={<button onClick={() => navigate('/service-map')} className="flex items-center gap-1.5 rounded-full bg-orange-50 px-3.5 py-2 text-[13px] font-bold text-brand-orange-dark transition active:scale-95 active:bg-orange-100"><Icon name="pin" className="h-4 w-4" strokeWidth={2.2} />Map view</button>}
          >
            <>
                <div className="flex rounded-2xl bg-slate-100 p-1 text-[13px] font-bold">
                  {AREAS.map((g) => (
                    <button key={g.key} onClick={() => setAreaTab(g.key)} className={`flex flex-1 items-center justify-center whitespace-nowrap rounded-xl py-2.5 transition ${areaTab === g.key ? 'bg-brand-orange text-white shadow-soft' : 'text-slate-500'}`}>{g.type}</button>
                  ))}
                </div>
                <p className="mb-3 mt-3 px-1 text-[13px] text-slate-500">
                  <b className="text-[15px] font-extrabold text-brand-navy">{totalPincodes(group)} pincodes</b> · {group.items.length} {group.items.length === 1 ? 'State/UT' : 'States/UTs'}
                </p>
                <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
                  {group.items.map((a) => (
                    <div key={a.name} className="flex items-center gap-3.5 px-4 py-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><Icon name="pin" className="h-5 w-5" strokeWidth={1.9} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-bold leading-tight">{a.name}</span>
                        <span className="block text-[12.5px] text-slate-500">{a.kind} · {a.cities} {a.cities === 1 ? 'city' : 'cities'}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[17px] font-extrabold leading-none">{a.pincodes}</span>
                        <span className="text-[11px] font-medium text-slate-500">pincodes</span>
                      </span>
                    </div>
                  ))}
                </div>
            </>
          </Section>

          <Section title="Contract">
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
              <div className="grid grid-cols-2 divide-x divide-y divide-slate-100">
                {CONTRACT.map(([k, v]) => (
                  <div key={k} className="px-4 py-2.5">
                    <p className="text-[11.5px] font-medium text-slate-500">{k}</p>
                    <p className={`mt-0.5 text-[14px] font-bold leading-snug ${v === 'Active' ? 'text-emerald-600' : ''}`}>{v}</p>
                  </div>
                ))}
              </div>
            </div>
            <button onClick={() => setDoc('Partner agreement')} className="mt-3 flex w-full items-center gap-3 rounded-3xl border border-slate-200/80 bg-white px-4 py-3 text-left shadow-soft transition active:bg-slate-50">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="list" className="h-5 w-5" strokeWidth={2} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-bold leading-tight">Partner agreement</span>
                <span className="block text-[12px] text-slate-500">Signed on 01 Apr 2025</span>
              </span>
              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-bold text-emerald-700">Signed</span>
              <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" />
            </button>
          </Section>

          <Section title="Pricing">
            <div className="flex rounded-2xl bg-slate-100 p-1 text-[13px] font-bold">
              {AREAS.map((g) => (
                <button key={g.key} onClick={() => setPriceTab(g.key)} className={`flex flex-1 items-center justify-center whitespace-nowrap rounded-xl py-2.5 transition ${priceTab === g.key ? 'bg-brand-orange text-white shadow-soft' : 'text-slate-500'}`}>{g.type}</button>
              ))}
            </div>
            <div className="mt-3 space-y-3">
              {PRICING[priceTab].map((p) => (
                <div key={p.type} className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11.5px] font-medium text-slate-500">Pricing type</p>
                      <p className="text-[17px] font-extrabold leading-tight tracking-tight">{p.type}</p>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                    {p.lines.map((l) => <p key={l} className="text-[14.5px] font-bold text-brand-navy">{l}</p>)}
                  </div>
                  {p.tollParking && <p className="mt-3 inline-flex rounded-full bg-orange-50 px-2.5 py-1 text-[11.5px] font-bold text-brand-orange-dark">Toll & parking extra</p>}
                </div>
              ))}
            </div>
            <p className="mt-3 px-1 text-[12px] text-slate-400">Pricing types selected at partner onboarding</p>
          </Section>
        </div>
      </div>
      {doc && <KycDoc doc={doc} org={me?.org} name={me?.name} onClose={() => setDoc(null)} />}
    </div>
  )
}
