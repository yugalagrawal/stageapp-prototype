import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getSession } from '../../data/session'
import { getDrop, dropPickups, dropPacks, dropTotals, unloadProgress, scanNextAtHub, flagHubPack, unflagHubPack, unloadDrop, DROP_STAGE } from '../../data/prs'
import { dropVehicle, clock, nextHubFor } from '../../data/ltTeam'
import { fmtDocket } from '../../data/docketKit'
import LtFrame, { CARD, CTA, GHOST, useTick } from '../../components/LtFrame'
import Icon from '../../components/Icon'
import Ring from '../../components/Ring'
import { fmtParcel } from '../../data/parcelLookup'

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
const docketsOf = (p) => ((p.dockets || []).filter(Boolean).map((d) => fmtDocket(d.docketNumber)).join(', ') || fmtDocket(p.docketNumber) || '—')

// Unload a vehicle: scan every parcel in, or flag it Missing / Damaged, then complete the unload.
export default function Unload() {
  const { id } = useParams()
  const navigate = useNavigate()
  const refresh = useTick(60000)
  const [last, setLast] = useState(null) // the parcel just scanned: { x, p }
  const d = getDrop(id)
  if (!d) return <LtFrame title="Unload" back><p className="mt-6 text-center text-slate-500">This unload is not available.</p></LtFrame>
  const v = dropVehicle(d)
  const ps = dropPickups(d)
  const pr = unloadProgress(d)

  // Done: summary
  if (d.stage === DROP_STAGE.DONE) {
    const t = dropTotals(d)
    return (
      <LtFrame title="Unloaded" subtitle={`${v.plate} · ${clock(d.completedAt)}`} back>
        <div className={`${CARD} flex flex-col items-center px-6 py-8 text-center`}>
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60"><Icon name="checkCircle" className="h-9 w-9" /></span>
          <p className="mt-4 text-[22px] font-extrabold tracking-tight">Vehicle unloaded</p>
          <p className="mt-1 text-[14.5px] text-slate-500">{d.hubName}</p>
          <div className="mt-5 grid w-full grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 pt-4">
            <div><p className="text-[22px] font-extrabold leading-none">{t.pickups}</p><p className="mt-1 text-[12px] font-medium text-slate-500">Pickups</p></div>
            <div><p className="text-[22px] font-extrabold leading-none">{pr.scanned}</p><p className="mt-1 text-[12px] font-medium text-slate-500">Scanned in</p></div>
            <div><p className={`text-[22px] font-extrabold leading-none ${pr.issues ? 'text-rose-600' : ''}`}>{pr.issues}</p><p className="mt-1 text-[12px] font-medium text-slate-500">Issues</p></div>
          </div>
        </div>
        {pr.issues > 0 && <p className="mt-3 px-1 text-[13px] leading-snug text-slate-500">Missing or damaged parcels are reported to Ops.</p>}
        <button onClick={() => navigate('/lt/inbound', { replace: true })} className={`${CTA} mt-5`}>Back to Inbound</button>
      </LtFrame>
    )
  }

  // Still on the way
  if (d.stage !== DROP_STAGE.ARRIVED) {
    return (
      <LtFrame title="On the way" subtitle={`${v.plate} · ${d.id}`} back>
        <div className={`${CARD} px-6 py-8 text-center`}>
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Icon name="truck" className="h-7 w-7" /></span>
          <p className="mt-3 text-[17px] font-extrabold tracking-tight">Vehicle has not arrived yet</p>
          <p className="mt-1 text-[13.5px] text-slate-500">You can unload it once the driver taps Arrived at Mini hub.</p>
        </div>
      </LtFrame>
    )
  }

  const scan = () => {
    const x = scanNextAtHub(d.id)
    if (x) setLast({ x, p: ps.find((q) => dropPacks(q).includes(x)) })
    refresh()
  }
  const nh = last ? nextHubFor(last.p, last.x) : null
  const sheet = last && (
    <div className="absolute inset-0 z-30 flex flex-col justify-end bg-brand-navy/50" onClick={() => setLast(null)}>
      <div className="rounded-t-[32px] bg-white px-5 pb-6 pt-3" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-200" />
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-[14px] font-bold text-emerald-700"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white"><Icon name="check" className="h-3.5 w-3.5" strokeWidth={3.2} /></span>Scanned</span>
          <span className="text-[13px] font-bold tabular-nums text-slate-500">{pr.done}/{pr.total}</span>
        </div>
        <p className="mt-4 text-[12.5px] font-bold uppercase tracking-[0.14em] text-slate-400">Sort to</p>
        <div className="mt-2 rounded-3xl px-5 py-7 text-white" style={{ backgroundColor: nh.color }}>
          <p className="text-[34px] font-extrabold leading-[1.05] tracking-tight">{nh.hub}</p>
          {nh.consignee && <p className="mt-2 text-[14.5px] font-semibold text-white/80">{nh.consignee}</p>}
        </div>
        <p className="mt-3 text-[15px] font-extrabold tabular-nums tracking-tight">{fmtParcel(last.x.packId)}</p>
        <p className="text-[12.5px] font-medium text-slate-500">{last.p.client} · Docket {docketsOf(last.p)}</p>
        {pr.left > 0 ? (
          <button onClick={scan} className={`${CTA} mt-5`}><Icon name="scan" className="h-6 w-6" strokeWidth={2.2} />Scan next parcel<span className="text-[14px] font-semibold text-white/80">· {pr.left} left</span></button>
        ) : (
          <button onClick={() => setLast(null)} className={`${CTA} mt-5`}>All scanned<Icon name="chevronRight" className="h-5 w-5" /></button>
        )}
        <button onClick={() => setLast(null)} className="mt-1 flex h-10 w-full items-center justify-center text-[13px] font-bold text-slate-500 active:opacity-60">Close</button>
      </div>
    </div>
  )
  const pct = pr.total ? Math.round((pr.done / pr.total) * 100) : 0
  return (
    <LtFrame title="Unload" subtitle={`${v.plate} · ${d.id}`} back overlay={sheet}>
      <div className={`${CARD} flex items-center gap-4 p-4 shadow-[0_16px_34px_-16px_rgba(249,115,22,.35)]`}>
        <Ring pct={pct} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold leading-tight">Parcels scanned in</p>
          <p className="mt-1 text-[28px] font-extrabold leading-none tracking-tight">{pr.done}<span className="text-[20px] font-semibold text-slate-400">/{pr.total}</span></p>
        </div>
        {pr.issues > 0 && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[12px] font-bold text-rose-600">{plural(pr.issues, 'issue')}</span>}
      </div>

      <div className={`${CARD} mt-3 flex items-center gap-3.5 p-3.5`}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600"><Icon name="driver" className="h-5 w-5" strokeWidth={2} /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-bold leading-tight">{v.driver}</p>
          <p className="truncate text-[12.5px] text-slate-500">{v.partner} · {v.plate}</p>
        </div>
        {v.phone && <a href={`tel:${v.phone}`} aria-label={`Call ${v.driver}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900/10 text-slate-900 active:scale-95"><Icon name="phone" className="h-[18px] w-[18px]" strokeWidth={2.2} /></a>}
      </div>

      <div className="mt-5 space-y-3">
        {ps.map((p) => {
          const packs = dropPacks(p)
          const left = packs.filter((x) => !x.hubScanned && !x.hubIssue)
          const finished = left.length === 0
          return (
            <div key={p.id} className={`${CARD} overflow-hidden`}>
              <div className="flex items-center gap-3 p-4 pb-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${finished ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-brand-orange'}`}>{finished ? <Icon name="check" className="h-[18px] w-[18px]" strokeWidth={2.8} /> : <Icon name="box" className="h-[18px] w-[18px]" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-extrabold leading-tight tracking-tight">{p.client}</p>
                  <p className="truncate text-[12.5px] font-semibold tabular-nums text-slate-500">Docket {docketsOf(p)}</p>
                </div>
                <p className="shrink-0 text-[13px] font-bold tabular-nums text-slate-500">{packs.length - left.length}/{packs.length}</p>
              </div>
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {packs.map((x) => (
                  <div key={x.packId} className="flex items-center gap-2.5 px-4 py-2.5">
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${x.hubScanned ? 'bg-emerald-500 text-white' : x.hubIssue ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-400 ring-1 ring-slate-200'}`}>
                      {x.hubScanned ? <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3.2} /> : x.hubIssue ? <Icon name="x" className="h-3.5 w-3.5" strokeWidth={3.2} /> : null}
                    </span>
                    <p className={`min-w-0 flex-1 truncate text-[14px] font-bold tabular-nums ${x.hubScanned || x.hubIssue ? 'text-slate-500' : ''}`}>{x.packId}</p>
                    {x.hubIssue ? (
                      <button onClick={() => { unflagHubPack(d.id, x.packId); refresh() }} className="text-[12.5px] font-bold text-rose-600 active:opacity-60">{x.hubIssue === 'missing' ? 'Missing' : 'Damaged'} · Undo</button>
                    ) : !x.hubScanned && (
                      <span className="flex shrink-0 gap-1.5">
                        {[['missing', 'Missing'], ['damaged', 'Damaged']].map(([k, label]) => (
                          <button key={k} onClick={() => { flagHubPack(d.id, x.packId, k); refresh() }} className="rounded-full px-2.5 py-1 text-[12px] font-bold text-rose-600 ring-1 ring-rose-200 transition active:bg-rose-50">{label}</button>
                        ))}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {pr.left > 0 ? (
        <button onClick={scan} className={`${CTA} mt-5`}><Icon name="scan" className="h-6 w-6" strokeWidth={2.2} />Scan parcel<span className="text-[14px] font-semibold text-white/80">· {pr.left} left</span></button>
      ) : (
        <button onClick={() => { unloadDrop(d.id, getSession()?.name); refresh() }} className={`${CTA} mt-5`}>Complete unload<Icon name="chevronRight" className="h-5 w-5" /></button>
      )}
      <p className="mt-3 px-1 text-center text-[13px] text-slate-500">Scan each parcel label. If a parcel is not there or is damaged, mark it.</p>
      <button onClick={() => navigate(-1)} className={`${GHOST} mt-3`}>Back</button>
    </LtFrame>
  )
}
