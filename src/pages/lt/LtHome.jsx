import { useNavigate } from 'react-router-dom'
import { getSession } from '../../data/session'
import { getAllDrops, unloadProgress, dropTotals, DROP_STAGE } from '../../data/prs'
import { myModules, dropVehicle, minsSince } from '../../data/ltTeam'
import LtFrame, { CARD, useTick } from '../../components/LtFrame'
import Icon from '../../components/Icon'

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

export default function LtHome() {
  const s = getSession()
  const navigate = useNavigate()
  useTick()
  const hub = s?.hub
  const mine = getAllDrops().filter((d) => !hub || d.hubName === hub)
  const waiting = mine.filter((d) => d.stage === DROP_STAGE.ARRIVED).sort((a, b) => a.arrivedAt - b.arrivedAt)
  const onWay = mine.filter((d) => d.stage === DROP_STAGE.ON_WAY)
  const done = mine.filter((d) => d.stage === DROP_STAGE.DONE)
  const unloaded = done.reduce((n, d) => n + dropTotals(d).parcels, 0)
  const issues = mine.reduce((n, d) => n + unloadProgress(d).issues, 0)
  const mods = myModules()
  const badge = { 'hub.inbound': waiting.length, 'hub.issues': issues }

  const header = (
    <div className="shrink-0 bg-[#FBFAF8] px-5 pb-4 pt-2">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-orange text-[18px] font-extrabold text-white">{s?.name?.[0]}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-slate-500">{greeting()}</p>
          <p className="truncate text-[20px] font-extrabold leading-tight tracking-tight">{s?.name?.split(' ')[0]}</p>
        </div>
        <span className="rounded-full bg-white px-3 py-1.5 text-[12px] font-bold text-slate-600 ring-1 ring-slate-200">{s?.roleLabel}</span>
      </div>
      {hub && <p className="mt-3 flex items-center gap-1.5 text-[13px] font-semibold text-slate-500"><Icon name="warehouse" className="h-4 w-4" strokeWidth={2} />{hub}</p>}
    </div>
  )

  return (
    <LtFrame header={header}>
      <div className={`${CARD} grid grid-cols-3 divide-x divide-slate-100 py-4`}>
        {[[waiting.length, 'Waiting', waiting.length ? 'text-brand-orange' : ''], [onWay.length, 'On the way', ''], [unloaded, 'Unloaded today', '']].map(([n, l, c]) => (
          <div key={l} className="px-3 text-center"><p className={`text-[26px] font-extrabold leading-none tracking-tight ${c}`}>{n}</p><p className="mt-1.5 text-[12px] font-medium text-slate-500">{l}</p></div>
        ))}
      </div>

      {waiting.length > 0 && (
        <section className="mt-6">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-[20px] font-extrabold tracking-tight">Waiting to unload</h2>
            <button onClick={() => navigate('/lt/inbound')} className="text-[13.5px] font-bold text-[#C2410C] active:opacity-60">View all</button>
          </div>
          <div className="space-y-3">
            {waiting.slice(0, 3).map((d) => {
              const v = dropVehicle(d)
              const t = dropTotals(d)
              const m = minsSince(d.arrivedAt)
              return (
                <button key={d.id} onClick={() => navigate(`/lt/unload/${d.id}`)} className={`${CARD} flex w-full items-center gap-3.5 p-4 text-left transition active:scale-[.99]`}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="truck" className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{v.plate}</span>
                    <span className="block truncate text-[12.5px] font-medium text-slate-500">{v.driver} · {t.parcels} parcels</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold ${m >= 20 ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' : 'bg-slate-100 text-slate-600'}`}>{m} min</span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      <section className="mt-7">
        <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Your work</h2>
        <div className="grid grid-cols-2 gap-3">
          {mods.map((m) => (
            <button key={m.key} disabled={!m.live} onClick={() => navigate(m.to)} className={`${CARD} relative flex flex-col items-start p-4 text-left transition ${m.live ? 'active:scale-[.98]' : 'opacity-60'}`}>
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${m.live ? 'bg-orange-50 text-brand-orange' : 'bg-slate-100 text-slate-500'}`}><Icon name={m.icon} className="h-5 w-5" strokeWidth={2} /></span>
              <span className="mt-3 text-[16px] font-extrabold leading-tight tracking-tight">{m.label}</span>
              <span className="text-[12.5px] font-medium text-slate-500">{m.sub}</span>
              {!m.live && <span className="absolute right-3 top-3 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">Soon</span>}
              {m.live && badge[m.key] > 0 && <span className="absolute right-3 top-3 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-red-600 px-1.5 text-[12px] font-bold text-white">{badge[m.key]}</span>}
            </button>
          ))}
        </div>
      </section>
    </LtFrame>
  )
}
