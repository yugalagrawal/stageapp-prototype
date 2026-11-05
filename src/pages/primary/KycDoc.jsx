import Icon from '../../components/Icon'

// Sample previews of the KYC documents captured at onboarding. All values are placeholders.
const Watermark = () => (
  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
    <span className="-rotate-12 text-[44px] font-black tracking-[0.2em] text-slate-900/[.06]">SAMPLE</span>
  </span>
)

function Pan({ org }) {
  return (
    <div className="relative aspect-[1.586] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-[#EAF1F4] via-[#F4F1E6] to-[#E3EDE8] p-4 shadow-[0_18px_40px_-16px_rgba(15,27,61,.45)] ring-1 ring-slate-300/70">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-700">Income Tax Department</p>
          <p className="text-[9.5px] font-semibold uppercase tracking-wide text-slate-500">Govt. of India</p>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-300/60 text-[9px] font-bold text-slate-600">IT</span>
      </div>
      <p className="mt-3 text-[9.5px] font-medium uppercase text-slate-500">Permanent Account Number Card</p>
      <p className="text-[22px] font-extrabold leading-tight tracking-[0.12em] text-slate-800">AABCS1234F</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <div><p className="text-[8.5px] uppercase text-slate-500">Name</p><p className="text-[11px] font-bold uppercase text-slate-800">{org}</p></div>
        <div><p className="text-[8.5px] uppercase text-slate-500">Date of incorporation</p><p className="text-[11px] font-bold text-slate-800">14/03/2012</p></div>
      </div>
      <div className="absolute bottom-3 right-4 text-right"><p className="font-serif text-[14px] italic text-slate-600">Authorised signatory</p></div>
      <Watermark />
    </div>
  )
}

function Gst({ org }) {
  const rows = [['Legal name', org], ['GSTIN', '06AABCS1234F1Z5'], ['Type', 'Regular'], ['Address', 'Plot 14, Sector 18, Udyog Vihar, Gurugram 122015'], ['Valid from', '01 Jul 2017']]
  return (
    <div className="relative w-full overflow-hidden rounded-2xl bg-white p-4 shadow-[0_18px_40px_-16px_rgba(15,27,61,.45)] ring-1 ring-slate-300/70">
      <p className="text-center text-[10px] font-bold uppercase tracking-wider text-slate-500">Government of India</p>
      <p className="mt-0.5 text-center text-[13px] font-extrabold uppercase text-slate-800">Registration Certificate</p>
      <p className="text-center text-[9.5px] font-semibold text-slate-500">Form GST REG-06</p>
      <div className="mt-3 space-y-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex gap-3 border-b border-slate-100 pb-1.5 text-[11px]">
            <span className="w-20 shrink-0 text-slate-500">{k}</span>
            <span className="font-bold text-slate-800">{v}</span>
          </div>
        ))}
      </div>
      <Watermark />
    </div>
  )
}

function Aadhaar({ name }) {
  return (
    <div className="relative aspect-[1.586] w-full overflow-hidden rounded-2xl bg-white p-4 shadow-[0_18px_40px_-16px_rgba(15,27,61,.45)] ring-1 ring-slate-300/70">
      <div className="h-1.5 w-full rounded-full bg-gradient-to-r from-orange-400 via-white to-emerald-500" />
      <div className="mt-3 flex gap-3">
        <span className="flex h-20 w-16 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-400"><Icon name="user" className="h-8 w-8" /></span>
        <div className="min-w-0">
          <p className="text-[8.5px] uppercase text-slate-500">Name</p>
          <p className="text-[13px] font-extrabold uppercase text-slate-800">{name}</p>
          <p className="mt-1.5 text-[8.5px] uppercase text-slate-500">Date of birth</p>
          <p className="text-[11px] font-bold text-slate-800">12/08/1984</p>
        </div>
      </div>
      <p className="mt-3 text-center text-[19px] font-extrabold tracking-[0.18em] text-slate-800">XXXX XXXX 4821</p>
      <Watermark />
    </div>
  )
}

function Agreement({ org }) {
  const clauses = ['Scope of services: pickups, deliveries and long haul', 'Rates and payment terms: weekly, every Friday', 'SLA, service levels and penalties', 'Term: 01 Apr 2025 to 31 Mar 2027']
  return (
    <div className="relative w-full overflow-hidden rounded-2xl bg-white p-4 shadow-[0_18px_40px_-16px_rgba(15,27,61,.45)] ring-1 ring-slate-300/70">
      <p className="text-center text-[10px] font-bold uppercase tracking-wider text-slate-500">LetsTransport</p>
      <p className="mt-0.5 text-center text-[13px] font-extrabold uppercase text-slate-800">Partner Service Agreement</p>
      <p className="text-center text-[9.5px] font-semibold text-slate-500">Contract no. LT-PTR-2025-0412</p>
      <p className="mt-3 text-[10.5px] leading-snug text-slate-600">Between <b className="text-slate-800">LetsTransport</b> and <b className="text-slate-800">{org}</b> (the Partner).</p>
      <ol className="mt-2 space-y-1.5">
        {clauses.map((c, i) => (
          <li key={c} className="flex gap-2 text-[10.5px] text-slate-700"><span className="font-bold text-slate-500">{i + 1}.</span>{c}</li>
        ))}
      </ol>
      <div className="mt-4 flex justify-between text-[9.5px] text-slate-500">
        <div><p className="font-serif text-[14px] italic text-slate-600">LetsTransport</p><p className="border-t border-slate-300 pt-0.5">Authorised signatory</p></div>
        <div className="text-right"><p className="font-serif text-[14px] italic text-slate-600">{org}</p><p className="border-t border-slate-300 pt-0.5">Partner</p></div>
      </div>
      <Watermark />
    </div>
  )
}

const DOCS = {
  'PAN card': { Preview: Pan, sub: 'Verified on 12 Apr 2025', tag: 'Verified' },
  'GST certificate': { Preview: Gst, sub: 'Verified on 12 Apr 2025', tag: 'Verified' },
  Aadhaar: { Preview: Aadhaar, sub: 'Verified on 12 Apr 2025', tag: 'Verified' },
  'Partner agreement': { Preview: Agreement, sub: 'Signed on 01 Apr 2025', tag: 'Signed' },
}

// Full-screen viewer opened from the KYC list.
export default function KycDoc({ doc, org, name, onClose }) {
  const { Preview, sub, tag } = DOCS[doc]
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end bg-slate-900/50">
      <div className="flex-1" onClick={onClose} />
      <div className="rounded-t-[28px] bg-white px-5 pb-8 pt-3 shadow-[0_-12px_40px_rgba(15,27,61,0.25)]">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-[19px] font-extrabold tracking-tight">{doc}</h3>
            <p className="text-[12.5px] text-slate-500">{sub}</p>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-bold text-emerald-700"><Icon name="check" className="h-3.5 w-3.5" strokeWidth={3} />{tag}</span>
        </div>
        <Preview org={org} name={name} />
        <button onClick={onClose} className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-brand-orange text-[15px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,.55)] transition active:scale-[.98]">Close</button>
      </div>
    </div>
  )
}
