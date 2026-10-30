import { useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { getPickup } from '../data/prs'
import { getDraft, draftKey } from '../data/docketDrafts'
import { fmtDocket, MODE_LABEL } from '../data/docketKit'
import { SheetViewer } from './CreateDocket'

// Older dockets carry no saved form copy: rebuild what each step needs from the docket itself.
function formFromDocket(k, d) {
  const cn = k.consignee ?? {}, cr = k.consignor ?? {}
  return {
    mode: k.mode, ewayBillNo: k.ewayBillNo || '', ewayStatus: k.ewayBillNo ? 'done' : 'manual', ewayDeclared: !k.ewayBillNo,
    consignorName: cr.name ?? '', consignorAddress: cr.address ?? '', consignorCity: cr.city ?? '', consignorPincode: cr.pincode ?? '',
    consigneeName: cn.name ?? '', consigneeAddress: cn.address ?? '', consigneeCity: cn.city ?? '', consigneePincode: cn.pincode ?? '', consigneeGstin: k.consigneeGstin ?? '',
    invoiceNo: k.invoiceNo ?? '', invoiceDate: k.invoiceDate ?? '', invoiceValue: k.invoiceValue ? String(k.invoiceValue) : '',
    goodsDescription: k.goodsDescription ?? '', hsnCode: k.hsnCode ?? '',
    actualWeightKg: String(d.actualWeightKg ?? ''), packagesCount: String(d.packagesCount ?? ''), packageRows: k.packageRows,
    handling: k.handling ?? [], contentType: k.contentType ?? '', contentDescription: k.contentDescription ?? '', hazardClass: k.hazardClass ?? '', unNumber: k.unNumber ?? '',
    paymentTerm: k.paymentTerm, riskCover: k.riskCover, podType: k.podType, gstPayableBy: k.gstPayableBy || 'consignor',
    policyNo: k.policyNo ?? '', insuredValue: k.insuredValue ? String(k.insuredValue) : '', showInsurance: !!k.policyNo, clientCode: k.clientCode ?? '', printPricing: k.printPricing,
  }
}

// A docket that is already created: preview it, then go on to print its labels.
export default function DocketView() {
  const { id, slot } = useParams()
  const navigate = useNavigate()
  const p = getPickup(id)
  const d = p?.dockets?.[Number(slot)]
  const docket = d?.docket
  if (!p || !d || !docket) return null
  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-9 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center gap-3">
            <button type="button" onClick={() => navigate(`/pickup/${id}/dockets`, { replace: true })} aria-label="Back" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
            <div className="min-w-0">
              <h1 className="text-[22px] font-extrabold leading-tight tracking-tight">Docket</h1>
              <p className="truncate text-[13px] font-medium text-slate-500">{p.id} · {p.client}</p>
            </div>
            <button type="button" onClick={() => { Object.assign(getDraft(draftKey(id, Number(slot))), { ...(docket._form ?? formFromDocket(docket, d)), step: 0 }); navigate(`/pickup/${id}/details?slot=${slot}&edit=1`) }} className="ml-auto flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13.5px] font-bold text-brand-navy shadow-soft ring-1 ring-slate-200 transition active:scale-95"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></svg>Edit</button>
          </div>
          <div className="relative mt-4 flex items-center rounded-2xl bg-white px-4 py-2 shadow-soft ring-1 ring-slate-200/70">
            <span className="w-[72px] shrink-0 text-[13px] font-bold uppercase tracking-wider text-brand-orange-dark">{MODE_LABEL[docket.mode]}</span>
            <p className="flex-1 text-right text-[34px] font-extrabold leading-[37px] tracking-tight tabular-nums">{fmtDocket(d.docketNumber)}</p>
          </div>
        </div>
        <div className="relative -mt-5 rounded-t-[28px] bg-white px-5 pb-6 pt-5">
          <SheetViewer docket={docket} />
        </div>
      </div>
      <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
        <button type="button" onClick={() => navigate(`/pickup/${id}/print-labels?docket=${slot}`)} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]">Start Labelling<Icon name="chevronRight" className="h-5 w-5" /></button>
      </div>
    </div>
  )
}
