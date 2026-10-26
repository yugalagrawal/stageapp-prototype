import Icon from '../../components/Icon'
import { Avatar } from '../../components/ui'

const BAND = {
  unassigned: { label: 'Needs a driver', cls: 'from-rose-500 to-red-600', note: 'Priority: High', bar: 'bg-rose-500' },
  not_started: { label: 'Not started', cls: 'from-indigo-400 to-indigo-500', bar: 'bg-indigo-500' },
  in_progress: { label: 'In progress', cls: 'from-orange-400 to-brand-orange', bar: 'bg-brand-orange' },
  completed: { label: 'Completed', cls: 'from-emerald-400 to-emerald-600', bar: 'bg-emerald-500' },
}

// Run-sheet card: coloured status band, id + hub, driver, progress. Unassigned ones carry the action.
export default function PrsCard({ prs, driver, onClick }) {
  const b = BAND[prs.state]
  return (
    <div role="button" tabIndex={0} onClick={onClick} className="block w-full cursor-pointer overflow-hidden rounded-3xl border border-slate-200/80 bg-white text-left shadow-card active:scale-[0.99]">
      <div className={`flex items-center justify-between bg-gradient-to-r ${b.cls} px-4 py-2.5 text-white`}>
        <span className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide">{prs.state === 'unassigned' && <Icon name="alert" className="h-4 w-4" />}{b.label}</span>
        {b.note && <span className="rounded-full bg-white/20 px-3 py-0.5 text-[12px] font-semibold ring-1 ring-white/30">{b.note}</span>}
      </div>
      <div className="p-4">
        <div className="flex items-start gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-pastel-peach text-ink-peach"><Icon name="list" className="h-6 w-6" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[18px] font-bold leading-tight tracking-tight text-slate-900">{prs.id}</p>
            <p className="mt-0.5 truncate text-[14px] text-slate-500">{prs.hubName}</p>
          </div>
          {prs.exceptions > 0 && <span className="flex shrink-0 items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[13px] font-semibold text-rose-600 ring-1 ring-rose-200"><Icon name="alert" className="h-3.5 w-3.5" />{prs.exceptions}</span>}
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5">
          <Avatar name={driver?.name} unassigned={!driver} size="w-9 h-9" />
          <p className="min-w-0 flex-1 truncate text-[15px] text-slate-700">{driver ? <>{driver.name}<span className="text-slate-400"> • {driver.vehicle}</span></> : <span className="text-slate-500">No driver yet</span>}</p>
        </div>

        <div className="mt-4">
          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${b.bar}`} style={{ width: `${prs.pct}%` }} /></div>
          <p className="mt-2 flex justify-between text-[13px] text-slate-500"><span>{prs.done} of {prs.total} pickups done</span><span>~{prs.weightKg} kg</span></p>
        </div>

        {prs.state === 'unassigned' && (
          <button onClick={(e) => { e.stopPropagation(); onClick() }} className="mt-4 flex h-12 w-full items-center justify-center rounded-full bg-brand-orange text-[16px] font-bold text-white shadow-[0_10px_20px_-8px_rgba(217,79,28,0.7)] active:bg-brand-orange-dark">Assign a driver</button>
        )}
      </div>
    </div>
  )
}
