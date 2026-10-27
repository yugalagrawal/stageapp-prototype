import PrimaryNav from '../../components/PrimaryNav'
import Icon from '../../components/Icon'
import MenuButton from '../../components/MenuButton'

// Primary (partner owner) Money tab — everything finance related lives here.
// Placeholder figures until the finance data is connected.
const MONTH = [
  { label: 'Pickups', amount: 112000, tone: 'bg-brand-orange' },
  { label: 'Deliveries', amount: 74400, tone: 'bg-amber-400' },
]
const RECENT = [
  { id: 1, icon: 'bank', title: 'Payout to bank ••4821', date: '23 Oct', amount: -42000 },
  { id: 2, icon: 'checkCircle', title: 'Run sheets settled · PRS-097, 098', date: '22 Oct', amount: 18600 },
  { id: 3, icon: 'checkCircle', title: 'Run sheets settled · DRS-188', date: '21 Oct', amount: 9400 },
  { id: 4, icon: 'alert', title: 'Deduction · damaged parcel', date: '20 Oct', amount: -1200 },
  { id: 5, icon: 'bank', title: 'Payout to bank ••4821', date: '16 Oct', amount: -38500 },
]

const inr = (n) => `₹${Math.abs(n).toLocaleString('en-IN')}`

function Stat({ label, value, tone = 'text-brand-navy' }) {
  return (
    <div className="flex-1 py-3 text-center">
      <p className={`text-[19px] font-extrabold leading-none tracking-tight ${tone}`}>{value}</p>
      <p className="mt-1 text-[12px] font-medium text-slate-500">{label}</p>
    </div>
  )
}

export default function Money() {
  const total = MONTH.reduce((s, m) => s + m.amount, 0)
  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-16 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center gap-3.5"><MenuButton /><h1 className="text-[24px] font-extrabold tracking-tight">Finance</h1></div>
          <p className="relative mt-3 text-[13px] font-semibold text-slate-500">Ready to be paid out</p>
          <p className="relative mt-0.5 text-[38px] font-extrabold leading-none tracking-tight">{inr(48250)}</p>
          <p className="relative mt-2 flex items-center gap-1.5 text-[13px] text-slate-500"><Icon name="calendar" className="h-4 w-4" />Next payout · Fri, 30 Oct</p>
        </div>

        <div className="relative -mt-9 rounded-t-[32px] bg-white px-5 pb-8">
          <div className="-mt-10 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_16px_34px_-14px_rgba(168,55,16,.35)]">
            <div className="flex divide-x divide-slate-100">
              <Stat label="This month" value={inr(total)} />
              <Stat label="Pending" value={inr(32100)} tone="text-amber-600" />
              <Stat label="Paid out" value={inr(80500)} tone="text-emerald-600" />
            </div>
          </div>

          <section className="mt-7">
            <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Where it came from</h2>
            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft">
              <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
                {MONTH.map((m) => <span key={m.label} className={m.tone} style={{ width: `${(m.amount / total) * 100}%` }} />)}
              </div>
              <div className="mt-3.5 space-y-2.5">
                {MONTH.map((m) => (
                  <div key={m.label} className="flex items-center gap-2.5 text-[14px]">
                    <span className={`h-2.5 w-2.5 rounded-full ${m.tone}`} />
                    <span className="flex-1 font-medium text-slate-600">{m.label}</span>
                    <span className="font-bold">{inr(m.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="mt-7">
            <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Recent activity</h2>
            <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
              {RECENT.map((r) => (
                <div key={r.id} className="flex items-center gap-3.5 p-3.5">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${r.icon === 'alert' ? 'bg-slate-100 text-rose-500' : 'bg-orange-50 text-brand-orange'}`}><Icon name={r.icon} className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-bold leading-tight">{r.title}</span>
                    <span className="mt-0.5 block text-[12.5px] text-slate-500">{r.date}</span>
                  </span>
                  <span className={`shrink-0 text-[15px] font-extrabold ${r.amount > 0 ? 'text-emerald-600' : 'text-slate-700'}`}>{r.amount > 0 ? '+' : '−'}{inr(r.amount)}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
      <PrimaryNav />
    </div>
  )
}
