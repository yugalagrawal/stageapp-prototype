import { useNavigate } from 'react-router-dom'
import { getSession } from '../../data/session'
import { getAllDrops, dropTotals, unloadProgress, DROP_STAGE } from '../../data/prs'
import { dropVehicle, clock } from '../../data/ltTeam'
import LtFrame, { CARD } from '../../components/LtFrame'
import Icon from '../../components/Icon'

// What this person has finished today. Same screen for every LT role; the rows depend on the role's modules.
export default function Activity() {
  const navigate = useNavigate()
  const s = getSession()
  const done = getAllDrops().filter((d) => d.stage === DROP_STAGE.DONE && (!s?.hub || d.hubName === s.hub)).sort((a, b) => b.completedAt - a.completedAt)
  return (
    <LtFrame title="Activity" subtitle="Done today">
      {done.length ? (
        <div className={`${CARD} divide-y divide-slate-100 overflow-hidden`}>
          {done.map((d) => {
            const v = dropVehicle(d)
            const pr = unloadProgress(d)
            return (
              <button key={d.id} onClick={() => navigate(`/lt/unload/${d.id}`)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-slate-50">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Icon name="check" className="h-[18px] w-[18px]" strokeWidth={2.6} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold leading-tight">Unloaded {v.plate}</span>
                  <span className="block truncate text-[12.5px] text-slate-500">{dropTotals(d).parcels} parcels{pr.issues ? ` · ${pr.issues} issues` : ''} · {clock(d.completedAt)}</span>
                </span>
                <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" />
              </button>
            )
          })}
        </div>
      ) : <div className={`${CARD} px-6 py-10 text-center text-[14px] text-slate-500`}>Nothing done yet today.</div>}
    </LtFrame>
  )
}
