import Icon from '../../components/Icon'
import { Avatar } from '../../components/ui'
import { isPickupDone } from '../../data/prs'
import { slotEnd } from './sla'

const STATUS = {
  unassigned: { label: 'Needs a driver', pill: 'bg-slate-100 text-rose-600' },
  not_started: { label: 'Not started', pill: 'bg-slate-100 text-slate-600' },
  in_progress: { label: 'In progress', pill: 'bg-orange-50 text-brand-orange-dark' },
  completed: { label: 'Completed', pill: 'bg-emerald-50 text-emerald-700' },
}

// "10:00 AM – 4:30 PM": earliest slot start to latest slot end of the run.
function runWindow(pickups = []) {
  const slots = pickups.map((p) => p.slot).filter(Boolean)
  if (!slots.length) return null
  const starts = slots.map((s) => s.split('–')[0].trim())
  const ends = slots.map((s) => s.split('–')[1]?.trim()).filter(Boolean)
  const min = (a, b) => (toMin(a) <= toMin(b) ? a : b)
  const max = (a, b) => (toMin(a) >= toMin(b) ? a : b)
  return `${starts.reduce(min)} – ${ends.reduce(max)}`
}
const toMin = (t) => slotEnd(t) ?? 0

// One segment per stop: green done, red late, amber problem, grey waiting.
function Stops({ prs, lateIds }) {
  const items = prs.pickups?.length ? prs.pickups : Array.from({ length: prs.total }, (_, i) => ({ id: `s${i}`, done: i < prs.done }))
  return (
    <div className="flex gap-1.5">
      {items.map((p) => {
        const done = p.status ? isPickupDone(p) : p.done
        const tone = done ? 'bg-emerald-500' : lateIds.includes(p.id) ? 'bg-rose-500' : p.exception ? 'bg-amber-400' : prs.state === 'in_progress' ? 'bg-orange-200' : 'bg-slate-200'
        return <span key={p.id} className={`h-2 flex-1 rounded-full ${tone}`} />
      })}
    </div>
  )
}

function Banner({ icon, children, cta, onClick }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl bg-slate-50 py-2 pl-3.5 pr-2">
      <Icon name={icon} className="h-[18px] w-[18px] shrink-0 text-rose-500" strokeWidth={2.1} />
      <p className="min-w-0 flex-1 text-[13.5px] font-bold leading-snug text-rose-600">{children}</p>
      <button onClick={(e) => { e.stopPropagation(); onClick() }} className="shrink-0 rounded-full bg-brand-orange px-4 py-2 text-[13px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(249,115,22,.6)] active:scale-95">{cta}</button>
    </div>
  )
}

// Run-sheet card: who has it, how far along (stop by stop), and what needs the partner right now.
export default function PrsCard({ prs, driver, unit = 'pickup', lateIds = [], onClick, onAct, onLate }) {
  const st = STATUS[prs.state]
  const offDuty = driver && !driver.onDuty && prs.state !== 'completed'
  const noDriver = prs.state === 'unassigned'
  const urgent = noDriver || offDuty || lateIds.length > 0
  const win = runWindow(prs.pickups)
  return (
    <div role="button" tabIndex={0} onClick={onClick} className={`cursor-pointer rounded-3xl bg-white p-4 text-left shadow-soft transition active:scale-[0.99] ${urgent ? 'border-2 border-rose-400' : 'border border-slate-200/80'}`}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[19px] font-extrabold leading-tight tracking-tight">{prs.id}</p>
          <p className="mt-0.5 truncate text-[13px] text-slate-500">{prs.hubName}</p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold ${st.pill}`}>{st.label}</span>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <Avatar name={driver?.name} unassigned={!driver} size="w-11 h-11" />
        <div className="min-w-0 flex-1">
          {driver ? (
            <>
              <p className="truncate text-[15.5px] font-bold leading-tight">{driver.name}{offDuty && <span className="ml-1.5" role="img" aria-label="Off duty">😴</span>}</p>
              <p className="mt-0.5 truncate text-[12.5px] text-slate-500">{driver.vehicle}</p>
            </>
          ) : (
            <p className="text-[15px] font-semibold text-slate-500">No driver yet</p>
          )}
        </div>
        {driver && <a href={`tel:${driver.mobile}`} onClick={(e) => e.stopPropagation()} aria-label={`Call ${driver.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-brand-orange transition active:scale-90 active:bg-brand-orange active:text-white"><Icon name="phone" className="h-[18px] w-[18px]" strokeWidth={2} /></a>}
      </div>

      <div className="mt-4">
        <Stops prs={prs} lateIds={lateIds} />
        <div className="mt-2.5 flex items-center justify-between text-[12.5px] text-slate-500">
          <span><b className="text-[13px] font-extrabold text-brand-navy">{prs.done}/{prs.total}</b> {unit}s done</span>
          <span>{win ? `${win} · ` : ''}~{prs.weightKg} kg</span>
        </div>
      </div>

      {urgent && (
        <div className="mt-3.5 space-y-2">
          {noDriver && <Banner icon="userPlus" cta="Assign" onClick={onAct}>No driver assigned</Banner>}
          {offDuty && <Banner icon="swap" cta="Change" onClick={onAct}>{driver.name} went off duty</Banner>}
          {lateIds.length > 0 && <Banner icon="clock" cta="View" onClick={onLate}>{lateIds.length} {unit}{lateIds.length > 1 ? 's' : ''} past SLA</Banner>}
        </div>
      )}
    </div>
  )
}
