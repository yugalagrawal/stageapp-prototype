import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPartner } from '../../data/session'
import { useDrawer } from '../../context/DrawerContext'
import PrimaryNav from '../../components/PrimaryNav'
import HeaderActions from '../../components/HelpCentre'
import Icon from '../../components/Icon'
import { Avatar, PrototypeTag } from '../../components/ui'
import { getPartnerOverview, greeting } from './shared'

// Primary (partner owner) home — LT brand: white canvas, soft rounded cards with a
// pastel corner circle, pastel icon pills, orange as the single action colour.
// Type scale: 28 title · 22 section · 17 item · 15 body · 13 caption · 12 overline.

const STATE = {
  unassigned: { label: 'Needs a driver', tag: 'bg-gradient-to-r from-rose-500 to-red-600 text-white', bar: 'bg-rose-500' },
  not_started: { label: 'Not started', tag: 'bg-gradient-to-r from-indigo-400 to-indigo-500 text-white', bar: 'bg-indigo-500' },
  in_progress: { label: 'In progress', tag: 'bg-gradient-to-r from-orange-400 to-brand-orange text-white', bar: 'bg-brand-orange' },
  completed: { label: 'Completed', tag: 'bg-gradient-to-r from-emerald-400 to-emerald-600 text-white', bar: 'bg-emerald-500' },
}

// White card with a soft pastel circle peeking out of the top-right corner.
function Tile({ corner = 'bg-pastel-blue', frost = false, tag, tagClass = '', className = '', onClick, children }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag onClick={onClick} className={`relative block w-full overflow-hidden rounded-[28px] border border-slate-200/80 ${frost ? 'bg-white/70 backdrop-blur' : 'bg-white'} text-left shadow-card ${onClick ? 'active:scale-[0.99]' : ''} ${className}`}>
      <span className={`pointer-events-none absolute -right-7 -top-7 h-24 w-24 rounded-full ${corner} opacity-80`} />
      {tag && <span className={`absolute right-0 top-0 z-10 rounded-bl-2xl px-3.5 py-1.5 text-[13px] font-semibold ${tagClass}`}>{tag}</span>}
      <div className="relative">{children}</div>
    </Tag>
  )
}

function Pill({ icon, tone, size = 'h-12 w-12' }) {
  return <span className={`flex ${size} shrink-0 items-center justify-center rounded-full ${tone}`}><Icon name={icon} className="h-6 w-6" /></span>
}

function Ring({ pct }) {
  const r = 38
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 96 96" className="h-24 w-24 -rotate-90">
        <circle cx="48" cy="48" r={r} fill="none" strokeWidth="10" className="stroke-pastel-peach" />
        <circle cx="48" cy="48" r={r} fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-brand-orange transition-all" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[24px] font-bold tracking-tight text-slate-900">{pct}<span className="text-[13px] font-semibold text-slate-500">%</span></span>
    </div>
  )
}

function Section({ title, chip, sub, action, onAction, right, children }) {
  return (
    <section className="mt-9">
      <div className="mb-3 flex items-end justify-between px-5">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="text-[22px] font-bold tracking-tight text-slate-900">{title}</h2>{chip}</div>
          {sub && <p className="mt-0.5 text-[14px] text-slate-500">{sub}</p>}
        </div>
        {right}
        {action && <button onClick={onAction} className="flex items-center pb-0.5 text-[15px] font-semibold text-brand-orange active:opacity-60">{action}<Icon name="chevronRight" className="h-4 w-4" /></button>}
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
  const firstUnassigned = o.unassigned[0]
  const [dutyTab, setDutyTab] = useState('on')
  const onDuty = o.drivers.filter((d) => d.onDuty)
  const offDuty = o.drivers.filter((d) => !d.onDuty)
  const shownDrivers = dutyTab === 'on' ? onDuty : offDuty
  const attention = o.unassigned.length + o.exceptionList.length
  const runningCount = o.prsList.filter((r) => r.state === 'in_progress').length
  const doneSheets = o.prsList.filter((r) => r.state === 'completed').length
  const date = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#F7F8FC]">
      <div className="flex-1 overflow-y-auto pb-10">
        {/* Header wash: airy blue → peach, like the brand app */}
        <div className="rounded-b-[36px] border-b border-slate-200/60 bg-gradient-to-br from-[#E8F0FF] via-white to-[#FFEFE3] pb-6">
        <div className="flex items-center justify-between px-5 pt-2">
          <button onClick={() => drawer?.open()} className="flex min-w-0 items-center gap-3 text-left" aria-label="Open menu">
            <span className="relative">
              <span className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-gradient-to-br from-orange-400 to-brand-orange text-[22px] font-bold text-white shadow-[0_8px_18px_-8px_rgba(217,79,28,0.7)]">{me.name[0]}</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-emerald-500 ring-2 ring-white" />
            </span>
            <span className="min-w-0">
              <span className="block text-[14px] text-slate-500">{greeting()},<span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-sky-700 ring-1 ring-sky-200">Primary hub</span></span>
              <span className="block truncate text-[22px] font-bold leading-tight tracking-tight text-slate-900">{me.name.split(' ')[0]}</span>
              <span className="block truncate text-[13px] text-slate-500">{me.org}</span>
            </span>
          </button>
          <HeaderActions />
        </div>

        {/* Today */}
        <div className="mt-6 flex items-center justify-between gap-3 px-5">
          <p className="flex items-center gap-2 text-[15px] text-slate-500"><Icon name="calendar" className="h-5 w-5" />{date}</p>
          {attention > 0 && <span className="rounded-full bg-amber-50 px-3 py-1 text-[13px] font-semibold text-amber-700 ring-1 ring-amber-200">{attention} Action{attention > 1 ? 's' : ''} Required</span>}
        </div>

        <div className="mx-5 mt-4">
          <Tile corner="bg-pastel-peach" frost className="p-5">
            <div className="flex items-center gap-5">
              <Ring pct={o.pct} />
              <div className="min-w-0">
                <p className="text-[15px] font-medium text-slate-500">Pickups done</p>
                <p className="mt-0.5 text-[32px] font-bold leading-none tracking-tight text-slate-900">{o.donePickups}<span className="text-[18px] font-semibold text-slate-400"> of {o.totalPickups}</span></p>
                <p className="mt-2 text-[14px] text-slate-500">{o.totalPickups - o.donePickups} pickups left today</p>
              </div>
            </div>
          </Tile>
        </div>

        <div className="mx-5 mt-3 grid grid-cols-2 gap-3">
          <Tile frost corner="bg-pastel-blue" onClick={() => navigate('/prs')} className="p-4">
            <div className="flex items-center gap-2.5">
              <Pill icon="list" tone="bg-pastel-blue text-ink-blue" size="h-9 w-9" />
              <p className="text-[14px] font-semibold text-slate-600">Run sheets</p>
            </div>
            <p className="mt-3 text-[30px] font-bold leading-none tracking-tight text-slate-900">{o.prsList.length}</p>
            <p className="mt-1.5 text-[13px] text-slate-500">{runningCount} running · {o.prsList.length - runningCount - doneSheets} to start{doneSheets ? ` · ${doneSheets} done` : ''}</p>
          </Tile>
          <Tile frost corner={o.unassigned.length ? 'bg-pastel-rose' : 'bg-pastel-mint'} onClick={() => navigate(o.unassigned.length ? `/prs/${o.unassigned[0].id}` : '/prs')} className="p-4">
            <div className="flex items-center gap-2.5">
              <Pill icon={o.unassigned.length ? 'alert' : 'checkCircle'} tone={o.unassigned.length ? 'bg-rose-50 text-rose-500' : 'bg-pastel-mint text-ink-mint'} size="h-9 w-9" />
              <p className="text-[14px] font-semibold text-slate-600">Needs action</p>
            </div>
            <p className={`mt-3 text-[30px] font-bold leading-none tracking-tight ${o.unassigned.length ? 'text-rose-600' : 'text-slate-900'}`}>{o.unassigned.length}</p>
            <p className="mt-1.5 text-[13px] text-slate-500">{o.unassigned.length ? `run sheet${o.unassigned.length > 1 ? 's' : ''} without a driver` : 'All have a driver'}</p>
          </Tile>
        </div>
        </div>

        {/* Needs attention */}
        {attention > 0 && (
          <Section title="Needs Attention" sub={`${attention} item${attention > 1 ? 's' : ''} to review`}>
            <div className="mx-5 space-y-3">
              {o.unassigned.map((r) => (
                <Tile key={r.id} corner="bg-transparent" tag="Urgent" tagClass="bg-gradient-to-r from-rose-500 to-red-600 text-white" className="border-rose-200 p-4 pl-5">
                  <span className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-rose-400 to-rose-600" />
                  <div className="flex items-center gap-4">
                    <Pill icon="user" tone="bg-rose-50 text-rose-500" />
                    <div className="min-w-0 flex-1 pr-14">
                      <p className="text-[17px] font-semibold leading-tight text-slate-900">{r.id} has no driver</p>
                      <p className="mt-0.5 text-[14px] text-slate-500">{r.total} pickup{r.total > 1 ? 's' : ''} waiting</p>
                    </div>
                  </div>
                  <button onClick={() => navigate(`/prs/${r.id}`)} className="mt-4 flex h-12 w-full items-center justify-center rounded-2xl bg-brand-orange text-[16px] font-bold text-white shadow-[0_8px_20px_-8px_rgba(217,79,28,0.6)] active:bg-brand-orange-dark">Assign a driver</button>
                </Tile>
              ))}
              {o.exceptionList.map(({ pickup, prs }) => {
                const d = o.drivers.find((x) => x.driverId === prs.driverId)
                return (
                  <Tile key={pickup.id} corner="bg-pastel-butter" onClick={() => navigate(`/prs/${prs.id}`)} className="p-4">
                    <div className="flex items-center gap-4">
                      <Pill icon="alert" tone="bg-pastel-butter text-ink-butter" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[17px] font-semibold leading-tight text-slate-900">{pickup.client}</p>
                        <p className="mt-0.5 truncate text-[14px] text-slate-500">{pickup.exception.note || 'Problem reported'} · {d?.name || prs.id}</p>
                      </div>
                      <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" />
                    </div>
                  </Tile>
                )
              })}
            </div>
          </Section>
        )}

        {/* Drivers */}
        <Section title="Your Drivers" right={
          <button
            role="switch"
            aria-checked={dutyTab === 'on'}
            aria-label="Show on duty or off duty drivers"
            onClick={() => setDutyTab(dutyTab === 'on' ? 'off' : 'on')}
            className="relative flex h-9 w-[172px] shrink-0 items-center rounded-full bg-slate-200/70 p-1 text-[13px] font-semibold"
          >
            <span className={`absolute inset-y-1 left-1 w-[82px] rounded-full shadow-soft transition-transform duration-200 ${dutyTab === 'on' ? 'translate-x-0 bg-emerald-500' : 'translate-x-[82px] bg-slate-600'}`} />
            <span className={`relative z-10 flex-1 text-center transition-colors ${dutyTab === 'on' ? 'text-white' : 'text-slate-500'}`}>On duty {onDuty.length}</span>
            <span className={`relative z-10 flex-1 text-center transition-colors ${dutyTab === 'off' ? 'text-white' : 'text-slate-500'}`}>Off duty {offDuty.length}</span>
          </button>
        }>
          {shownDrivers.length === 0 ? (
            <div className="mx-5 rounded-[28px] border border-slate-200/80 bg-white px-6 py-10 text-center shadow-card">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-pastel-mint text-ink-mint"><Icon name="users" className="h-7 w-7" /></span>
              <p className="mt-3 text-[17px] font-semibold text-slate-900">{dutyTab === 'on' ? 'No drivers on duty' : 'Everyone is on duty'}</p>
              <p className="mt-0.5 text-[14px] text-slate-500">{dutyTab === 'on' ? 'Switch a driver on duty from the Drivers tab.' : 'No driver is off duty right now.'}</p>
            </div>
          ) : (
            <div className="mx-5 divide-y divide-slate-100 overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-card">
              {shownDrivers.map((d) => {
                const free = d.onDuty && !d.prs
                const running = d.prs?.state === 'in_progress'
                const st = !d.onDuty ? { t: 'Off duty', dot: 'bg-slate-300', c: 'text-slate-500' }
                  : running ? { t: 'On a run', dot: 'bg-brand-orange', c: 'text-orange-600' }
                  : d.prs ? { t: 'Ready to start', dot: 'bg-indigo-400', c: 'text-indigo-600' }
                  : { t: 'Available', dot: 'bg-emerald-500', c: 'text-emerald-600' }
                return (
                  <button key={d.driverId} onClick={() => navigate(d.prs ? `/prs/${d.prs.id}` : '/drivers')} className={`block w-full p-4 text-left active:bg-slate-50 ${!d.onDuty ? 'opacity-70' : ''}`}>
                    <div className="flex items-center gap-4">
                      <span className="relative shrink-0">
                        <Avatar name={d.name} size="w-14 h-14" />
                        <span className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full ring-2 ring-white ${st.dot}`} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[17px] font-semibold leading-tight text-slate-900">{d.name}</span>
                        <span className="mt-0.5 block truncate text-[14px] text-slate-500">{d.vehicle}</span>
                        <span className={`mt-1 block text-[14px] font-medium ${st.c}`}>{st.t}{d.prs ? <span className="font-normal text-slate-400"> • {d.prs.id}</span> : null}</span>
                      </span>
                      {free && firstUnassigned ? (
                        <span onClick={(e) => { e.stopPropagation(); navigate(`/prs/${firstUnassigned.id}`) }} className="shrink-0 rounded-full bg-brand-orange px-4 py-2 text-[14px] font-bold text-white">Assign</span>
                      ) : <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" />}
                    </div>
                    {d.prs && (
                      <div className="mt-3 pl-[72px]">
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${running ? 'bg-brand-orange' : 'bg-indigo-400'}`} style={{ width: `${d.prs.pct}%` }} /></div>
                        <p className="mt-1.5 text-[13px] text-slate-500">{d.prs.done} of {d.prs.total} pickups done</p>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </Section>

        {/* Run sheets */}
        <Section title="Active Run Sheets" sub={`${active.length} of ${o.prsList.length} need action today`} action="See all" onAction={() => navigate('/prs')}>
          <div className="mx-5 space-y-3">
            {active.map((r) => {
              const d = o.drivers.find((x) => x.driverId === r.driverId)
              const st = STATE[r.state]
              return (
                <Tile key={r.id} corner="bg-transparent" tag={st.label} tagClass={st.tag} onClick={() => navigate(`/prs/${r.id}`)} className="p-4 pt-5">
                  <div className="flex items-center gap-4">
                    <Pill icon="list" tone="bg-pastel-peach text-ink-peach" />
                    <div className="min-w-0 pr-24">
                      <p className="text-[18px] font-bold leading-tight tracking-tight text-slate-900">{r.id}</p>
                      <p className="mt-0.5 truncate text-[14px] text-slate-500">{r.hubName}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-3 border-t border-slate-100 pt-4">
                    <Avatar name={d?.name} unassigned={!d} size="w-9 h-9" />
                    <p className="min-w-0 flex-1 truncate text-[15px] text-slate-700">{d ? <>{d.name}<span className="text-slate-400"> · {d.vehicle}</span></> : <span className="text-slate-500">No driver yet</span>}</p>
                    {r.exceptions > 0 && <span className="flex items-center gap-1 rounded-full bg-pastel-rose px-2.5 py-1 text-[13px] font-semibold text-ink-rose"><Icon name="alert" className="h-3.5 w-3.5" />{r.exceptions}</span>}
                  </div>
                  <div className="mt-4">
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${st.bar}`} style={{ width: `${r.pct}%` }} /></div>
                    <p className="mt-2 flex justify-between text-[13px] text-slate-500"><span>{r.done} of {r.total} pickups done</span><span>~{r.weightKg} kg</span></p>
                  </div>
                </Tile>
              )
            })}
            {active.length === 0 && <div className="rounded-3xl bg-pastel-mint p-6 text-center text-[16px] font-medium text-ink-mint">All run sheets are completed.</div>}
          </div>
        </Section>

        <p className="mx-5 mt-8 text-center text-[13px] leading-snug text-slate-400">LT assigns run sheets automatically to drivers who are on duty. Open a run sheet to change its driver.</p>
      </div>
      <PrimaryNav />
    </div>
  )
}
