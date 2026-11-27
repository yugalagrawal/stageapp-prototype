import { getSession } from '../../data/session'
import { getAllDrops, dropPickups, dropPacks } from '../../data/prs'
import { dropVehicle } from '../../data/ltTeam'
import LtFrame, { CARD } from '../../components/LtFrame'
import Icon from '../../components/Icon'

// Parcels flagged Missing or Damaged while unloading at this hub.
export default function Issues() {
  const hub = getSession()?.hub
  const items = getAllDrops().filter((d) => !hub || d.hubName === hub).flatMap((d) => dropPickups(d).flatMap((p) => dropPacks(p).filter((x) => x.hubIssue).map((x) => ({ x, p, d }))))
  return (
    <LtFrame title="Issues" subtitle={hub} back>
      {items.length ? (
        <div className={`${CARD} divide-y divide-slate-100 overflow-hidden`}>
          {items.map(({ x, p, d }) => (
            <div key={x.packId} className="flex items-center gap-3 px-4 py-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600"><Icon name="alert" className="h-[18px] w-[18px]" strokeWidth={2.2} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14.5px] font-bold tabular-nums leading-tight">{x.packId}</p>
                <p className="truncate text-[12.5px] text-slate-500">{p.client} · {dropVehicle(d).plate}</p>
              </div>
              <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-1 text-[12px] font-bold text-rose-600">{x.hubIssue === 'missing' ? 'Missing' : 'Damaged'}</span>
            </div>
          ))}
        </div>
      ) : <div className={`${CARD} px-6 py-10 text-center text-[14px] text-slate-500`}>No issues so far. Parcels marked Missing or Damaged while unloading show here.</div>}
    </LtFrame>
  )
}
