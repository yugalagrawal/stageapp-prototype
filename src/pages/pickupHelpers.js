import { PICKUP_STATUS, labelRoute, EXCEPTION_TYPE, EXCEPTION_LABEL } from '../data/prs'

// Parcel count is often unknown at booking and weight is only an estimate, so
// neither is a headline number: weight shows as "~120 kg", parcels only when known.
export const today = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })
const parcels = (p) => p.packagesCount ?? p.packagesEstimate
const parcelWord = (n) => (n === 1 ? 'parcel' : 'parcels')
const weightText = (p) => (p.estWeightKg ? `~${p.estWeightKg} kg` : null)
export const loadText = (p) => [parcels(p) ? `${parcels(p)} ${parcelWord(parcels(p))}` : null, weightText(p)].filter(Boolean).join(' · ')

// Plain-language state for a pickup: label, dot colour, pill colour.
export function plainStatus(p) {
  if (p.exception) {
    const t = p.exception.type
    if (t === EXCEPTION_TYPE.REATTEMPT) return { label: 'Reattempt', dot: 'bg-slate-500', pill: 'bg-slate-100 text-slate-700' }
    if (t === EXCEPTION_TYPE.CANCELLED || t === EXCEPTION_TYPE.MISSED) return { label: EXCEPTION_LABEL[t], dot: 'bg-rose-500', pill: 'bg-rose-50 text-rose-700' }
    return { label: 'Problem reported', dot: 'bg-rose-500', pill: 'bg-slate-100 text-rose-600' }
  }
  switch (p.status) {
    case PICKUP_STATUS.PENDING: return { label: 'Not started', dot: 'bg-slate-400', pill: 'bg-slate-100 text-slate-600' }
    case PICKUP_STATUS.DETAILS_PENDING: return { label: 'Add parcel details', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700' }
    case PICKUP_STATUS.LABEL_PENDING: return { label: 'Print stickers', dot: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700' }
    case PICKUP_STATUS.SCANNING: return { label: `Scanning ${p.scannedCount} of ${p.packagesCount}`, dot: 'bg-brand-orange', pill: 'bg-orange-50 text-orange-700' }
    case PICKUP_STATUS.PICKED_UP: return { label: 'Done', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700' }
    case PICKUP_STATUS.REACHED_MINI_HUB: return { label: 'Dropped at hub', dot: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700' }
    default: return { label: 'Not started', dot: 'bg-slate-400', pill: 'bg-slate-100 text-slate-600' }
  }
}

export function nextRouteFor(p) {
  if (p.status === PICKUP_STATUS.PENDING) return `/pickup/${p.id}/start`
  if (p.status === PICKUP_STATUS.DETAILS_PENDING) return `/pickup/${p.id}/dockets`
  if (p.status === PICKUP_STATUS.LABEL_PENDING) return labelRoute(p)
  if (p.status === PICKUP_STATUS.SCANNING) return `/pickup/${p.id}/scan`
  return `/pickup/${p.id}`
}

export function ctaLabel(p) {
  if (p.status === PICKUP_STATUS.PENDING) return 'Arrived at Pickup'
  if (p.status === PICKUP_STATUS.DETAILS_PENDING) return 'Create Dockets'
  if (p.status === PICKUP_STATUS.LABEL_PENDING) return 'Print Stickers'
  if (p.status === PICKUP_STATUS.SCANNING) return `Scan Parcels (${p.scannedCount}/${p.packagesCount})`
  return 'View Pickup'
}


// "10:00 AM – 12:00 PM" -> "10 AM – 12 PM" (whole hours lose their :00).
export const slotShort = (slot) => slot.replace(/:00/g, '')

// "Pickup before 12 PM": the end of the slot, as a short time.
export const pickupBefore = (slot) => {
  const m = (slot.split(' – ')[1] || slot).match(/(\d{1,2}):?(\d{2})?\s*(AM|PM)?/i)
  if (!m) return slot
  return `${String(+m[1]).padStart(2, '0')}:${m[2] || '00'} ${(m[3] || '').toUpperCase()}`.trim()
}
// Estimated dockets for a pickup (placeholder until booking carries it): roughly one docket per 8 parcels.
export const estDockets = (p) => p.docketsEstimate ?? Math.max(1, Math.ceil((p.packagesEstimate || 1) / 8))

// A driver is on one kind of work at a time; it names the card (PRS = pickups, DRS = deliveries, else long haul).
export const WORK = {
  PRS: { tag: 'PRS', noun: 'Pickups', next: 'Next pickup', seq: 'Pickup sequence' },
  DRS: { tag: 'DRS', noun: 'Deliveries', next: 'Next delivery', seq: 'Delivery sequence' },
  LH: { tag: 'Long Haul', noun: 'Trips', next: 'Next hub', seq: 'Manifest sequence' },
}
export const workOf = (run) => WORK[(run?.id || '').slice(0, 3)] || (run?.id?.startsWith('LH') ? WORK.LH : WORK.PRS)

