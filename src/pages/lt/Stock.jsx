import { getSession } from '../../data/session'
import { getAllDrops, dropPickups, dropPacks, DROP_STAGE } from '../../data/prs'
import LtFrame, { CARD } from '../../components/LtFrame'
import Icon from '../../components/Icon'

// Parcels unloaded and scanned in at this hub, by client. Demo values: outbound is not modelled yet.
export default function Stock() {
  const hub = getSession()?.hub
  const rows = {}
  getAllDrops().filter((d) => d.stage === DROP_STAGE.DONE && (!hub || d.hubName === hub)).forEach((d) => dropPickups(d).forEach((p) => {
    const n = dropPacks(p).filter((x) => x.hubScanned).length
    if (n) rows[p.client] = (rows[p.client] || 0) + n
  }))
  const list = Object.entries(rows).sort((a, b) => b[1] - a[1])
  const total = list.reduce((n, [, c]) => n + c, 0)
  return (
    <LtFrame title="Hub stock" subtitle={hub} back>
      <div className={`${CARD} flex items-center gap-4 p-4`}>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="box" className="h-6 w-6" /></span>
        <div><p className="text-[28px] font-extrabold leading-none tracking-tight">{total}</p><p className="mt-1 text-[13px] font-medium text-slate-500">parcels at the hub</p></div>
      </div>
      {list.length ? (
        <div className={`${CARD} mt-4 divide-y divide-slate-100 overflow-hidden`}>
          {list.map(([c, n]) => <div key={c} className="flex items-center justify-between px-4 py-3.5"><p className="truncate text-[15px] font-bold">{c}</p><p className="shrink-0 text-[14px] font-bold text-slate-500">{n} parcels</p></div>)}
        </div>
      ) : <p className="mt-6 px-2 text-center text-[14px] text-slate-500">Parcels you unload show up here.</p>}
    </LtFrame>
  )
}
