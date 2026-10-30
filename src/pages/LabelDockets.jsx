import { useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { getPickup, labelRows } from '../data/prs'
import { fmtDocket } from '../data/docketKit'

// "Start Labelling" with several dockets: ask which docket to label and scan next.
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'

export default function LabelDockets() {
  const { id } = useParams()
  const navigate = useNavigate()
  const p = getPickup(id)
  if (!p) return null
  const rows = labelRows(p)
  const left = rows.filter((r) => r.state !== 'done').length
  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <button onClick={() => navigate(`/pickup/${id}/dockets`, { replace: true })} aria-label="Back" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <h1 className="relative mt-4 text-[30px] font-extrabold leading-tight tracking-tight">Which docket?</h1>
          <p className="relative text-[15px] font-medium text-slate-500">{p.id} · {p.client} · {left} left to label</p>
        </div>
        <div className="relative -mt-6 space-y-3 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          {rows.map((r) => (
            <button key={r.index} onClick={() => navigate(r.state === 'done' ? `/pickup/${id}/docket/${r.index}` : r.state === 'scanning' ? `/pickup/${id}/scan` : `/pickup/${id}/print-labels?docket=${r.index}`)} style={{ animation: `scan-rise .45s ${100 + r.index * 90}ms cubic-bezier(.2,.8,.3,1) both` }} className={`${CARD} flex w-full items-center gap-3.5 p-4 text-left transition active:bg-slate-50`}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${r.state === 'done' ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-brand-orange'}`}><Icon name={r.state === 'done' ? 'check' : 'tag'} className="h-5 w-5" strokeWidth={2.4} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16.5px] font-extrabold leading-tight tracking-tight">{(r.d.consignee?.name || '').split(',')[0] || 'Consignee'}</span>
                <span className="block truncate text-[13px] text-slate-500">Docket {fmtDocket(r.d.docketNumber)} · {r.d.packagesCount} {r.d.packagesCount === 1 ? 'package' : 'packages'}</span>
              </span>
              <span className={`shrink-0 text-[13px] font-bold ${r.state === 'done' ? 'text-emerald-600' : 'text-brand-orange-dark'}`}>{r.state === 'done' ? 'Labelled' : r.state === 'scanning' ? 'Continue' : 'Label'}</span>
              <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" strokeWidth={2.4} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
