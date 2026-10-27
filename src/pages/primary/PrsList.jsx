import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPartner } from '../../data/session'
import { isPickupDone } from '../../data/prs'
import PrimaryNav from '../../components/PrimaryNav'
import HeaderActions from '../../components/HelpCentre'
import MenuButton from '../../components/MenuButton'
import Icon from '../../components/Icon'
import PrsCard from './PrsCard'
import ModeSwitch from './ModeSwitch'
import { useViewMode } from './viewMode'
import { getPartnerOverview } from './shared'
import { getDeliveryOverview } from './deliveryMock'
import { deliveryBreaches, pickupBreaches } from './sla'

// Needs action = no driver, or the driver went off duty. Those float to the top.
const ORDER = { unassigned: 0, in_progress: 1, not_started: 2, completed: 3 }
const needsAction = (r, drivers) => r.state === 'unassigned' || (r.state !== 'completed' && drivers.some((d) => d.driverId === r.driverId && !d.onDuty))
const urgentCount = (o) => o.prsList.filter((r) => needsAction(r, o.drivers)).length

const DAY = 86400000
const dateOf = (offset) => new Date(Date.now() + offset * DAY)
const dayLabel = (offset) => (offset === 0 ? 'Today' : offset === -1 ? 'Yesterday' : offset === 1 ? 'Tomorrow' : dateOf(offset).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }))

// Prototype history: earlier days show a couple of finished run sheets; future days are empty
// (LT assigns trips on the day). Replace with the real run-sheet-by-date source.
function runsFor(offset, todays) {
  if (offset === 0) return todays
  if (offset > 0) return []
  return todays.slice(0, 2).map((r) => ({ ...r, id: r.id.replace(/\d+$/, (n) => String(Number(n) + offset * 3)), state: 'completed', done: r.total, pct: 100, exceptions: 0 }))
}

function DateStrip({ offset, onPick, onOpenCalendar }) {
  const start = Math.min(-6, offset)
  const end = Math.max(1, offset)
  const days = Array.from({ length: end - start + 1 }, (_, i) => start + i)
  const selRef = useRef(null)
  useEffect(() => { selRef.current?.scrollIntoView({ inline: 'center', block: 'nearest' }) }, [offset])

  return (
    <div className="-mx-5 mb-5 flex items-center gap-2 px-5">
      <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto py-1">
        {days.map((d) => {
          const on = d === offset
          const dt = dateOf(d)
          return (
            <button key={d} ref={on ? selRef : null} onClick={() => onPick(d)} className={`flex w-[52px] shrink-0 flex-col items-center rounded-2xl py-2 transition ${on ? 'bg-brand-orange text-white shadow-[0_8px_16px_-8px_rgba(217,79,28,.7)]' : 'bg-slate-100 text-slate-600'}`}>
              <span className={`text-[11px] font-semibold ${on ? 'text-white/85' : 'text-slate-400'}`}>{dt.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              <span className="text-[18px] font-extrabold leading-tight">{dt.getDate()}</span>
              <span className={`mt-0.5 h-1 w-1 rounded-full ${d === 0 ? (on ? 'bg-white' : 'bg-brand-orange') : 'bg-transparent'}`} />
            </button>
          )
        })}
      </div>
      <button onClick={onOpenCalendar} aria-label="Pick a date" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange active:bg-orange-100">
        <Icon name="calendar" className="h-5 w-5" strokeWidth={2} />
      </button>
    </div>
  )
}

// In-app month calendar (a native date picker would open outside the phone).
function CalendarSheet({ offset, onPick, onClose }) {
  const sel = dateOf(offset)
  const [view, setView] = useState(new Date(sel.getFullYear(), sel.getMonth(), 1))
  const today = new Date()
  const first = new Date(view.getFullYear(), view.getMonth(), 1)
  const lead = (first.getDay() + 6) % 7 // Monday-first
  const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)]
  const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  const toOffset = (day) => {
    const t = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    return Math.round((new Date(view.getFullYear(), view.getMonth(), day) - t) / DAY)
  }
  const shift = (n) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1))

  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end bg-slate-900/40">
      <div className="flex-1" onClick={onClose} />
      <div className="rounded-t-[28px] bg-white px-5 pb-8 pt-3 shadow-[0_-12px_40px_rgba(15,27,61,0.25)]">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
        <div className="flex items-center justify-between">
          <button onClick={() => shift(-1)} aria-label="Previous month" className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 active:bg-slate-200"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <h3 className="text-[18px] font-extrabold tracking-tight">{view.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h3>
          <button onClick={() => shift(1)} aria-label="Next month" className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 active:bg-slate-200"><Icon name="chevronRight" className="h-5 w-5" strokeWidth={2.4} /></button>
        </div>
        <div className="mt-4 grid grid-cols-7 text-center text-[11.5px] font-semibold text-slate-400">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="py-1">{d}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((day, i) => {
            if (!day) return <span key={i} />
            const dt = new Date(view.getFullYear(), view.getMonth(), day)
            const on = same(dt, sel)
            const isToday = same(dt, today)
            return (
              <button key={i} onClick={() => { onPick(toOffset(day)); onClose() }} className={`mx-auto flex h-10 w-10 items-center justify-center rounded-full text-[15px] font-semibold transition active:scale-90 ${on ? 'bg-brand-orange text-white shadow-[0_8px_16px_-8px_rgba(217,79,28,.7)]' : isToday ? 'bg-orange-50 text-brand-orange' : 'text-slate-700'}`}>{day}</button>
            )
          })}
        </div>
        <button onClick={() => { onPick(0); onClose() }} className="mt-4 flex h-12 w-full items-center justify-center rounded-2xl bg-orange-50 text-[15px] font-semibold text-brand-orange-dark active:bg-orange-100">Go to today</button>
      </div>
    </div>
  )
}

export default function PrsList() {
  const navigate = useNavigate()
  const me = getPartner()
  const [mode, setMode] = useViewMode()
  const [tabPick, setTab] = useState(null) // null = auto (Needs action if any, else Active)
  const [offset, setOffset] = useState(0) // days from today
  const [calOpen, setCalOpen] = useState(false)
  const pickDate = (d) => { setOffset(d); setTab(d < 0 ? 'done' : null) }
  const [toast, setToast] = useState('')
  const pickups = getPartnerOverview(me.partnerId)
  const deliveries = getDeliveryOverview(me.partnerId)
  const deliveriesMode = mode === 'deliveries'
  const o = deliveriesMode ? deliveries : pickups
  const unit = deliveriesMode ? 'delivery' : 'pickup'
  const breaches = deliveriesMode ? deliveryBreaches(o.prsList, o.drivers) : pickupBreaches(o.prsList, o.drivers, isPickupDone)
  const lateIdsOf = (id) => breaches.filter((b) => b.runId === id).map((b) => b.id)

  const dayRuns = runsFor(offset, o.prsList)
  const sorted = [...dayRuns].sort((a, b) => (Number(needsAction(b, o.drivers)) - Number(needsAction(a, o.drivers))) || ORDER[a.state] - ORDER[b.state])
  const isNeeds = (r) => r.state !== 'completed' && (needsAction(r, o.drivers) || lateIdsOf(r.id).length > 0)
  const needs = sorted.filter(isNeeds)
  const active = sorted.filter((r) => r.state !== 'completed' && !isNeeds(r))
  const done = sorted.filter((r) => r.state === 'completed')
  const tab = tabPick ?? (needs.length ? 'needs' : 'active')
  const shown = { needs, active, done }[tab]

  const open = (r) => {
    if (deliveriesMode || offset !== 0) { setToast(offset !== 0 ? 'Past trip details are coming soon' : 'Delivery trip screen is coming soon'); setTimeout(() => setToast(''), 2200) } else navigate(`/prs/${r.id}`)
  }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <MenuButton />
            <div>
              <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">Trips</h1>
              <p className="text-[13px] font-medium text-slate-500">{mode === 'longhaul' ? 'Coming soon' : `${dayRuns.length} trip${dayRuns.length === 1 ? '' : 's'} · ${dayLabel(offset)}`}</p>
            </div>
            </div>
            <HeaderActions />
          </div>
          <div className="relative mt-4"><ModeSwitch mode={mode} onChange={setMode} counts={{ pickups: urgentCount(pickups), deliveries: urgentCount(deliveries) }} /></div>
        </div>

        <div className="relative -mt-6 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          {mode === 'longhaul' ? (
            <div className="mt-2 flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-14 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-orange-50 text-brand-orange"><Icon name="truck" className="h-8 w-8" strokeWidth={1.8} /></span>
              <h2 className="mt-5 text-[22px] font-extrabold tracking-tight">Long Haul is coming soon</h2>
              <p className="mt-2 max-w-[260px] text-[14px] leading-relaxed text-slate-500">Long-distance trips will be managed here, just like pickups and deliveries.</p>
            </div>
          ) : (
            <>
              <DateStrip offset={offset} onPick={pickDate} onOpenCalendar={() => setCalOpen(true)} />
              <h2 className="text-[20px] font-extrabold tracking-tight">{dayLabel(offset)}</h2>
              <div className="mb-4 mt-3 flex rounded-2xl bg-slate-100 p-1 text-[13px] font-bold">
                {[['needs', 'Needs action', needs.length], ['active', 'Active', active.length], ['done', 'Completed', done.length]].map(([k, label, n]) => {
                  const on = tab === k
                  const urgent = k === 'needs' && n > 0
                  return (
                    <button key={k} onClick={() => setTab(k)} className={`flex ${k === 'needs' ? 'flex-[1.3]' : 'flex-1'} items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-1 py-2.5 text-[12.5px] transition ${on ? 'bg-brand-orange text-white shadow-soft' : 'text-slate-500'}`}>
                      {label}
                      <span className={`flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${urgent ? (on ? 'bg-white text-rose-600' : 'bg-rose-500 text-white') : on ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-500'}`}>{n}</span>
                    </button>
                  )
                })}
              </div>
              <div className="space-y-3">
                {shown.length === 0 ? (
                  <div className="rounded-3xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-soft">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="list" className="h-7 w-7" /></span>
                    <p className="mt-3 text-[16px] font-bold">{offset > 0 ? 'No trips yet' : tab === 'needs' ? 'Nothing needs action' : tab === 'active' ? 'No other active trips' : 'Nothing completed'}</p>{offset > 0 && <p className="mt-1 text-[13px] text-slate-500">LT assigns trips on the day</p>}
                  </div>
                ) : (
                  shown.map((r) => <PrsCard key={r.id} prs={r} unit={unit} lateIds={lateIdsOf(r.id)} driver={o.drivers.find((d) => d.driverId === r.driverId)} onClick={() => open(r)} onAct={() => open(r)} onLate={() => navigate(`/sla?mode=${deliveriesMode ? 'deliveries' : 'pickups'}`)} />)
                )}
              </div>
            </>
          )}
        </div>
      </div>
      {calOpen && <CalendarSheet offset={offset} onPick={pickDate} onClose={() => setCalOpen(false)} />}
      {toast && <div className="pointer-events-none absolute inset-x-6 bottom-[96px] z-50 rounded-2xl bg-brand-navy px-4 py-3 text-center text-[14px] font-semibold text-white shadow-xl">{toast}</div>}
      <PrimaryNav />
    </div>
  )
}
