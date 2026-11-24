import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getPickup, clearException, isPickupDone, isClosedOut, PICKUP_STATUS, EXCEPTION_LABEL } from '../data/prs'
import Icon from '../components/Icon'
import { ctaLabel, loadText, nextRouteFor, plainStatus } from './pickupHelpers'

// One pickup: who, where, when, how much — and the one next action. Same look as the partner screens.
const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <span className="text-[13.5px] text-slate-500">{label}</span>
      <span className="text-right text-[15px] font-bold">{value}</span>
    </div>
  )
}

export default function PickupDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const pickup = getPickup(id)
  // Module state is mutated in place; bump to re-render (navigate(0) would wipe the mock session).
  const [, bump] = useState(0)

  if (!pickup) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-[16px] font-bold">Pickup not found</p>
        <button onClick={() => navigate(-1)} className="rounded-full bg-brand-orange px-5 py-2.5 text-[14px] font-semibold text-white">Go back</button>
      </div>
    )
  }

  const isDone = isPickupDone(pickup)
  const st = plainStatus(pickup)
  const captured = pickup.status !== PICKUP_STATUS.PENDING && pickup.status !== PICKUP_STATUS.DETAILS_PENDING
  const scanning = pickup.status === PICKUP_STATUS.SCANNING || isDone
  const pct = pickup.packagesCount ? Math.round((pickup.scannedCount / pickup.packagesCount) * 100) : 0

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[#FBFAF8] px-5 pb-12 pt-2">
          <div className="relative flex items-center justify-between">
            <button onClick={() => navigate(-1)} aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
            <h1 className="text-[17px] font-extrabold tracking-tight">Pickup</h1>
            <span className="w-11" />
          </div>
          <div className="relative mt-4 flex items-start gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-orange text-[24px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(249,115,22,.7)]">{pickup.sequence}</span>
            <div className="min-w-0">
              <p className="text-[24px] font-extrabold leading-tight tracking-tight">{pickup.client}</p>
              <span className={`mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-bold ${st.pill}`}><span className={`h-2 w-2 rounded-full ${st.dot}`} />{st.label}</span>
            </div>
          </div>
        </div>

        <div className="relative -mt-6 space-y-4 rounded-t-[32px] bg-white px-5 pb-8 pt-6">
          {pickup.exception && (
            <div className={`${CARD} border-2 !border-rose-400 p-4`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-rose-600">{EXCEPTION_LABEL[pickup.exception.type]}</span>
                  {pickup.exception.reasonLabel && <p className="mt-1 text-[15px] font-bold leading-snug">{pickup.exception.reasonLabel}</p>}
                  {pickup.exception.when && <p className="text-[14px] font-semibold leading-snug">{`Come back: ${pickup.exception.when}`}</p>}
                  {pickup.exception.note && <p className="text-[14px] leading-snug text-slate-600">{pickup.exception.note}</p>}
                  <p className="mt-0.5 text-[12.5px] text-slate-500">{pickup.exception.auto ? 'Marked automatically' : 'Reported'} {pickup.exception.at}{pickup.exception.photo ? ' · photo attached' : ''}</p>
                </div>
                <button onClick={() => { clearException(id); bump((n) => n + 1) }} className="shrink-0 rounded-full bg-orange-50 px-4 py-2 text-[13px] font-bold text-brand-orange-dark active:bg-orange-100">{pickup.exception.type === 'cancelled' ? 'Withdraw' : 'Retry pickup'}</button>
              </div>
            </div>
          )}

          {/* Where & when */}
          <div className={`${CARD} p-4`}>
            <p className="flex items-start gap-2.5 text-[15.5px] leading-snug text-slate-600">
              <Icon name="pin" className="mt-0.5 h-5 w-5 shrink-0 text-brand-orange" strokeWidth={2} />{pickup.address}, {pickup.city} {pickup.pincode}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-50 p-3.5">
                <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-slate-500"><Icon name="clock" className="h-4 w-4 text-brand-orange" strokeWidth={2} />Pickup time</span>
                <span className="mt-1 block text-[15.5px] font-bold leading-tight">{pickup.slot}</span>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3.5">
                <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-slate-500"><Icon name="box" className="h-4 w-4 text-brand-orange" strokeWidth={2} />Load</span>
                <span className="mt-1 block text-[15.5px] font-bold leading-tight">{loadText(pickup) || 'Not known yet'}</span>
              </div>
            </div>
            <div className="mt-3 flex gap-3">
              <a href={`tel:${pickup.consignor.phone}`} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-orange-50 text-[16px] font-bold text-brand-orange-dark transition active:scale-[.98] active:bg-orange-100"><Icon name="phone" className="h-5 w-5" strokeWidth={2} />Call {pickup.consignor.name.split(' ')[0]}</a>
              <a href={`https://maps.google.com/?q=${encodeURIComponent(pickup.address + ', ' + pickup.city)}`} target="_blank" rel="noreferrer" className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-orange-50 text-[16px] font-bold text-brand-orange-dark transition active:scale-[.98] active:bg-orange-100"><Icon name="navigate" className="h-5 w-5" strokeWidth={2} />Navigate</a>
            </div>
          </div>

          {/* Who to meet */}
          <div className={`${CARD} flex items-center gap-3.5 p-4`}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[18px] font-bold text-brand-orange">{pickup.consignor.name[0]}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] font-medium text-slate-500">Meet at pickup</span>
              <span className="block truncate text-[16.5px] font-bold leading-tight">{pickup.consignor.name}</span>
              <span className="block text-[13px] text-slate-500">{pickup.consignor.phone}</span>
            </span>
          </div>

          {/* Captured on site */}
          {captured && (
            <section className="pt-3">
              <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Captured on site</h2>
              <div className={`${CARD} divide-y divide-slate-100 overflow-hidden`}>
                {pickup.docketNumber && <Row label="Docket" value={pickup.docketNumber} />}
                <Row label="Consignee" value={pickup.consignee?.company} />
                {pickup.consignee?.phone && <Row label="Contact" value={`${pickup.consignee?.name} · ${pickup.consignee?.phone}`} />}
                <Row label="Weight" value={`${pickup.actualWeightKg} kg`} />
                <Row label="Parcels" value={pickup.packagesCount} />
              </div>
            </section>
          )}

          {/* Scanning progress */}
          {scanning && (
            <section className="pt-3">
              <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Scanning</h2>
              <div className={`${CARD} p-4`}>
                <div className="flex items-end justify-between">
                  <span className="text-[13.5px] text-slate-500">Parcels scanned</span>
                  <span className="text-[24px] font-extrabold leading-none tracking-tight">{pickup.scannedCount}<span className="text-[16px] font-semibold text-slate-400"> / {pickup.packagesCount}</span></span>
                </div>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-orange transition-all" style={{ width: `${pct}%` }} /></div>
              </div>
            </section>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
        {isClosedOut(pickup) ? (
          <p className="flex h-14 items-center justify-center gap-2 text-[16px] font-bold text-rose-600"><Icon name="alert" className="h-6 w-6" />{EXCEPTION_LABEL[pickup.exception.type]} · stop closed</p>
        ) : isDone ? (
          <p className="flex h-14 items-center justify-center gap-2 text-[16px] font-bold text-emerald-600"><Icon name="checkCircle" className="h-6 w-6" />{pickup.status === PICKUP_STATUS.REACHED_MINI_HUB ? 'Dropped at hub' : 'Picked up · ready to drop at hub'}</p>
        ) : (
          <>
            <button onClick={() => navigate(nextRouteFor(pickup))} className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,0.6)] transition active:scale-[.98] active:bg-brand-orange-dark">{ctaLabel(pickup)}<Icon name="chevronRight" className="h-6 w-6" /></button>
            <button onClick={() => navigate(`/pickup/${id}/exception`)} className="mt-2 flex h-11 w-full items-center justify-center gap-2 text-[15px] font-bold text-rose-600 active:opacity-60"><Icon name="alert" className="h-[18px] w-[18px]" strokeWidth={2} />Report an issue</button>
          </>
        )}
      </div>
    </div>
  )
}
