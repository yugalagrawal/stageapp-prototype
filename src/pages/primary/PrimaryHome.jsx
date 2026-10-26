import { useNavigate } from 'react-router-dom'
import { getPartner } from '../../data/session'
import { useDrawer } from '../../context/DrawerContext'
import PrimaryNav from '../../components/PrimaryNav'
import HeaderActions from '../../components/HelpCentre'
import Icon from '../../components/Icon'
import { Avatar, PrototypeTag } from '../../components/ui'
import { getPartnerOverview, greeting } from './shared'

// Primary (partner owner) home — brand look: airy blue→peach header wash, frosted stat tiles,
// pastel chips, one orange action colour, red band for what needs a driver.
// Type scale: 24 title · 22 section · 17 item · 15 body · 13 caption · 12 overline.

const BAND = {
  unassigned: { label: 'Needs a driver', cls: 'from-rose-500 to-red-600', note: 'Priority: High' },
  not_started: { label: 'Not started', cls: 'from-indigo-400 to-indigo-500' },
  in_progress: { label: 'In progress', cls: 'from-orange-400 to-brand-orange' },
  completed: { label: 'Completed', cls: 'from-emerald-400 to-emerald-600' },
}

const BAR = { unassigned: 'bg-rose-500', not_started: 'bg-indigo-500', in_progress: 'bg-brand-orange', completed: 'bg-emerald-500' }

function Chip({ tone, children, className = '' }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-bold uppercase tracking-wide ${tone} ${className}`}>{children}</span>
}

function Bar({ pct, cls = 'bg-gradient-to-r from-indigo-400 to-violet-400' }) {
  return <div className="h-2 overflow-hidden rounded-full bg-slate-200/70"><div className={`h-full rounded-full transition-all ${cls}`} style={{ width: `${pct}%` }} /></div>
}

function Stat({ label, value, sub, right, pct, bar, onClick }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className="rounded-3xl border border-slate-200/70 bg-white/70 p-4 text-left backdrop-blur active:bg-white">
      <p className="text-[13px] font-semibold leading-tight text-slate-600">{label}</p>
      <div className="mt-2 flex items-baseline justify-between gap-1">
        <p className="text-[30px] font-bold leading-none tracking-tight text-slate-900">{value}{sub != null && <span className="text-[16px] font-semibold text-slate-400">/{sub}</span>}</p>
        {right && <span className="text-[12px] text-slate-400">{right}</span>}
      </div>
      <div className="mt-3"><Bar pct={pct} cls={bar} /></div>
    </Tag>
  )
}

function Section({ title, chip, sub, action, onAction, children }) {
  return (
    <section className="mt-9">
      <div className="mb-3 flex items-center justify-between gap-2 px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-[22px] font-bold tracking-tight text-slate-900">{title}</h2>
          {chip}
          {sub && <span className="text-[14px] font-medium text-slate-400">{sub}</span>}
        </div>
        {action && <button onClick={onAction} className="flex shrink-0 items-center text-[15px] font-semibold text-brand-orange active:opacity-60">{action}<Icon name="chevronRight" className="h-4 w-4" /></button>}
      </div>
      {children}
    </section>
  )
}

export default function PrimaryHome() {
  const navigate = useNavigate()
  const drawer = useDrawer()
  const me = getPartner()
  const o = getPartnerOverview(me.partnerId)
  const active = o.prsList.filter((r) => r.state !== 'completed')
  const attention = o.unassigned.length + o.exceptionList.length
  const date = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
  const pctOf = (a, b) => (b ? Math.round((a / b) * 100) : 0)
  const firstUnassigned = o.unassigned[0]

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#F7F8FC]">
      <div className="flex-1 overflow-y-auto pb-10">
        {/* Header wash */}
        <div className="rounded-b-[36px] border-b border-slate-200/60 bg-gradient-to-br from-[#E8F0FF] via-white to-[#FFEFE3] px-5 pb-6 pt-2">
          <div className="flex items-center justify-between">
            <button onClick={() => drawer?.open()} className="flex min-w-0 items-center gap-3 text-left" aria-label="Open menu">
              <span className="relative">
                <span className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-gradient-to-br from-orange-400 to-brand-orange text-[22px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(217,79,28,0.7)]">{me.name[0]}</span>
                <span className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-emerald-500 ring-2 ring-white" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-[14px] text-slate-500">{greeting()},<Chip tone="bg-sky-100 text-sky-700 ring-1 ring-sky-200">Primary hub</Chip></span>
                <span className="block truncate text-[22px] font-bold leading-tight tracking-tight text-slate-900">{me.name.split(' ')[0]} · {me.org.split(' ')[0]}</span>
              </span>
            </button>
            <HeaderActions />
          </div>
          <div className="mt-1"><PrototypeTag role="Primary" /></div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-[15px] text-slate-600"><Icon name="calendar" className="h-5 w-5 text-slate-400" />Today's Operations <span className="text-slate-300">•</span> <span className="text-slate-400">{date}</span></p>
            {attention > 0 && <Chip tone="bg-amber-50 text-amber-700 ring-1 ring-amber-200" className="normal-case tracking-normal text-[13px] font-semibold">{attention} Action Required</Chip>}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <Stat label="Run Sheets" value={o.prsList.length} right="total" pct={o.prsList.length ? 100 : 0} onClick={() => navigate('/prs')} />
            <Stat label="Drivers Active" value={o.onRun} sub={o.drivers.length} pct={pctOf(o.onRun, o.drivers.length)} bar="bg-emerald-400" onClick={() => navigate('/drivers')} />
            <Stat label="Pickups Done" value={o.donePickups} sub={o.totalPickups} pct={pctOf(o.donePickups, o.totalPickups)} bar="bg-brand-orange" />
          </div>

          <div className="mt-3 rounded-3xl border border-slate-200/70 bg-white/70 p-4 backdrop-blur">
            <div className="flex items-center justify-between text-[15px]"><span className="text-slate-600">Overall Completion</span><span className="font-bold text-slate-900">{o.pct}%</span></div>
            <div className="mt-2.5"><Bar pct={o.pct} cls="bg-gradient-to-r from-orange-300 to-brand-orange" /></div>
          </div>
        </div>

        {/* Needs attention */}
        {attention > 0 && (
          <Section title="Needs Attention" chip={<Chip tone="bg-rose-50 text-rose-600 ring-1 ring-rose-200">Action required</Chip>} sub={`${attention} item${attention > 1 ? 's' : ''} to review`}>
            <div className="mx-5 space-y-3">
              {o.unassigned.map((r) => (
                <div key={r.id} className="relative overflow-hidden rounded-3xl border border-rose-200 bg-white p-4 pl-5 shadow-card">
                  <span className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-rose-400 to-rose-600" />
                  <div className="flex items-start gap-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-500"><Icon name="alert" className="h-6 w-6" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[17px] font-semibold leading-tight text-slate-900">{r.id} has no driver <Chip tone="bg-rose-50 text-rose-600 ring-1 ring-rose-200" className="!px-2 !py-0.5 !text-[11px]">Urgent</Chip></p>
                      <p className="mt-1 text-[14px] leading-snug text-slate-500">No on-duty driver was available • {r.total} pickup{r.total > 1 ? 's' : ''}</p>
                    </div>
                  </div>
                  <button onClick={() => navigate(`/prs/${r.id}`)} className="mt-4 flex h-12 w-full items-center justify-center rounded-full bg-brand-orange text-[16px] font-bold text-white shadow-[0_10px_20px_-8px_rgba(217,79,28,0.7)] active:bg-brand-orange-dark">Assign a driver</button>
                </div>
              ))}
              {o.exceptionList.map(({ pickup, prs }) => {
                const d = o.drivers.find((x) => x.driverId === prs.driverId)
                return (
                  <button key={pickup.id} onClick={() => navigate(`/prs/${prs.id}`)} className="relative block w-full overflow-hidden rounded-3xl border border-amber-200 bg-white p-4 pl-5 text-left shadow-card active:scale-[0.99]">
                    <span className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-amber-300 to-amber-500" />
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600"><Icon name="alert" className="h-6 w-6" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[17px] font-semibold leading-tight text-slate-900">{pickup.client}</p>
                        <p className="mt-0.5 truncate text-[14px] text-slate-500">{pickup.exception.note || 'Problem reported'} • {d?.name || prs.id}</p>
                      </div>
                      <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" />
                    </div>
                  </button>
                )
              })}
            </div>
          </Section>
        )}

        {/* Drivers */}
        <Section title="Your Drivers" chip={<Chip tone="bg-slate-100 text-slate-600 normal-case tracking-normal text-[13px] font-semibold">{o.drivers.length} On Fleet</Chip>} action="See All" onAction={() => navigate('/drivers')}>
          <div className="mx-5 space-y-3">
            {o.drivers.map((d) => {
              const ring = !d.onDuty ? 'ring-slate-300' : d.prs?.state === 'in_progress' ? 'ring-brand-orange' : 'ring-emerald-500'
              const dot = !d.onDuty ? 'bg-slate-300' : 'bg-emerald-500'
              const free = d.onDuty && !d.prs
              return (
                <div key={d.driverId} className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-card">
                  <div className="flex items-center gap-3.5">
                    <span className="relative">
                      <span className={`block rounded-full p-[3px] ring-[3px] ${ring}`}><Avatar name={d.name} size="w-12 h-12" /></span>
                      <span className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full ring-2 ring-white ${dot}`} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[17px] font-semibold leading-tight text-slate-900">{d.name.split(' ')[0]}<span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-[12px] font-semibold text-slate-600">{d.vehicle}</span></p>
                      <p className="mt-0.5 truncate text-[14px] text-slate-500">{d.name}</p>
                    </div>
                    <a href={`tel:${d.mobile || ''}`} aria-label={`Call ${d.name}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 active:bg-slate-200"><Icon name="phone" className="h-5 w-5" /></a>
                  </div>
                  <div className="mt-3.5 flex flex-wrap gap-2 border-t border-slate-100 pt-3.5">
                    {d.prs
                      ? <Chip tone="bg-orange-50 text-orange-700 ring-1 ring-orange-200" className="normal-case tracking-normal text-[13px] font-semibold">{d.prs.id} • {d.prs.done}/{d.prs.total} done</Chip>
                      : <Chip tone="bg-amber-50 text-amber-700 ring-1 ring-amber-200" className="normal-case tracking-normal text-[13px] font-semibold"><span className="h-2 w-2 rounded-full bg-amber-500" />No Run Sheet</Chip>}
                    <Chip tone={d.onDuty ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-500'} className="normal-case tracking-normal text-[13px] font-semibold">{!d.onDuty ? 'Off Duty' : free ? 'Available Now' : 'On Duty'}</Chip>
                    {free && firstUnassigned && (
                      <button onClick={() => navigate(`/prs/${firstUnassigned.id}`)} className="rounded-full bg-orange-50 px-3 py-1 text-[13px] font-semibold text-brand-orange ring-1 ring-orange-200 active:bg-orange-100">Assign {firstUnassigned.id}</button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </Section>

        {/* Run sheets */}
        <Section title="Active Run Sheets" chip={<Chip tone="bg-orange-50 text-orange-600 ring-1 ring-orange-100">{active.length} Active</Chip>} action="See All" onAction={() => navigate('/prs')}>
          <div className="mx-5 space-y-3">
            {active.map((r) => {
              const d = o.drivers.find((x) => x.driverId === r.driverId)
              const b = BAND[r.state]
              return (
                <button key={r.id} onClick={() => navigate(`/prs/${r.id}`)} className="block w-full overflow-hidden rounded-3xl border border-slate-200/80 bg-white text-left shadow-card active:scale-[0.99]">
                  <div className={`flex items-center justify-between bg-gradient-to-r ${b.cls} px-4 py-2.5 text-white`}>
                    <span className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide">{r.state === 'unassigned' && <Icon name="alert" className="h-4 w-4" />}{b.label}</span>
                    {b.note && <span className="rounded-full bg-white/20 px-3 py-0.5 text-[12px] font-semibold ring-1 ring-white/30">{b.note}</span>}
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[18px] font-bold leading-tight tracking-tight text-slate-900">{r.id}</p>
                        <p className="mt-0.5 truncate text-[14px] text-slate-500">{r.hubName}</p>
                      </div>
                      {r.exceptions > 0 && <span className="flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[13px] font-semibold text-rose-600 ring-1 ring-rose-200"><Icon name="alert" className="h-3.5 w-3.5" />{r.exceptions}</span>}
                    </div>
                    <div className="mt-3.5 flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5">
                      <Avatar name={d?.name} unassigned={!d} size="w-9 h-9" />
                      <p className="min-w-0 flex-1 truncate text-[15px] text-slate-700">{d ? <>{d.name}<span className="text-slate-400"> • {d.vehicle}</span></> : <span className="text-slate-500">No driver yet</span>}</p>
                    </div>
                    <div className="mt-3.5">
                      <Bar pct={r.pct} cls={BAR[r.state]} />
                      <p className="mt-2 flex justify-between text-[13px] text-slate-500"><span>{r.done} of {r.total} pickups done</span><span>~{r.weightKg} kg</span></p>
                    </div>
                  </div>
                </button>
              )
            })}
            {active.length === 0 && <div className="rounded-3xl bg-emerald-50 p-6 text-center text-[16px] font-medium text-emerald-700">All run sheets are completed.</div>}
          </div>
        </Section>

        <p className="mx-5 mt-8 text-center text-[13px] leading-snug text-slate-400">LT assigns run sheets automatically to drivers who are on duty. Open a run sheet to change its driver.</p>
      </div>
      <PrimaryNav />
    </div>
  )
}
