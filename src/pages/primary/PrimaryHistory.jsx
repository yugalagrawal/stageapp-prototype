import { useState } from 'react'
import PrimaryNav from '../../components/PrimaryNav'
import HeaderActions from '../../components/HelpCentre'
import MenuButton from '../../components/MenuButton'
import Icon from '../../components/Icon'
import ModeSwitch from './ModeSwitch'
import { useViewMode } from './viewMode'
import { HISTORY } from './historyMock'

// History — completed work, newest first, grouped by day. Same header language as Home / Trips / My Fleet.
export default function PrimaryHistory() {
  const [mode, setMode] = useViewMode()
  const [q, setQ] = useState('')
  const kind = mode === 'deliveries' ? 'deliveries' : 'pickups'
  const noun = kind === 'deliveries' ? 'deliveries' : 'pickups'
  const all = HISTORY[kind]
  const term = q.trim().toLowerCase()
  const rows = all.filter((r) => !term || [r.client, r.ref, r.driver].some((v) => v.toLowerCase().includes(term)))
  const days = [...new Set(rows.map((r) => r.day))]
  const onTime = all.filter((r) => !r.late).length
  const pct = Math.round((onTime / all.length) * 100)

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <MenuButton />
              <div>
                <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">History</h1>
                <p className="text-[13px] font-medium text-slate-500">{mode === 'longhaul' ? 'Coming soon' : `${all.length} ${noun} completed`}</p>
              </div>
            </div>
            <HeaderActions />
          </div>
          <div className="relative mt-4"><ModeSwitch mode={mode} onChange={setMode} /></div>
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
              <div className="flex divide-x divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
                {[[all.length, 'Completed', 'text-brand-navy'], [`${pct}%`, 'On time', 'text-emerald-600'], [all.length - onTime, 'Late', all.length - onTime ? 'text-amber-600' : 'text-brand-navy']].map(([v, label, tone]) => (
                  <div key={label} className="flex-1 py-3.5 text-center">
                    <p className={`text-[22px] font-extrabold leading-none tracking-tight ${tone}`}>{v}</p>
                    <p className="mt-1 text-[12px] font-medium text-slate-500">{label}</p>
                  </div>
                ))}
              </div>

              <label className="mt-4 flex h-12 items-center gap-2.5 rounded-2xl bg-slate-100 px-4 focus-within:ring-2 focus-within:ring-brand-orange">
                <Icon name="search" className="h-[18px] w-[18px] shrink-0 text-slate-400" strokeWidth={2} />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search client, docket or driver" className="min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:font-normal placeholder:text-slate-400" />
                {q && <button onClick={() => setQ('')} aria-label="Clear" className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-slate-500"><Icon name="x" className="h-3.5 w-3.5" strokeWidth={2.4} /></button>}
              </label>

              {rows.length === 0 ? (
                <p className="mt-6 rounded-3xl border border-slate-200/80 px-6 py-10 text-center text-[15px] font-bold text-slate-500 shadow-soft">Nothing found</p>
              ) : (
                days.map((day) => (
                  <section key={day} className="mt-6">
                    <h2 className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.12em] text-slate-400">{day}</h2>
                    <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
                      {rows.filter((r) => r.day === day).map((r) => (
                        <div key={r.ref} className="flex items-center gap-3.5 px-4 py-3.5">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><Icon name="checkCircle" className="h-5 w-5" strokeWidth={2} /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-bold leading-tight">{r.client}</span>
                            <span className="mt-0.5 block truncate text-[12.5px] text-slate-500">{r.ref} · {r.driver}</span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-[13px] font-bold">{r.time}</span>
                            <span className={`block text-[11.5px] font-semibold ${r.late ? 'text-amber-600' : 'text-emerald-600'}`}>{r.late ? `${r.late} min late` : 'On time'}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                ))
              )}
            </>
          )}
        </div>
      </div>
      <PrimaryNav />
    </div>
  )
}
