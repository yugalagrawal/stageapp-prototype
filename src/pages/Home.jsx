import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPickups, getActivePrs, isReadyForMiniHub, isPickupDone, isPrsNotificationSeen, markPrsNotificationSeen, PICKUP_STATUS } from '../data/prs'
import { getPartner } from '../data/session'
import { useDrawer } from '../context/DrawerContext'
import BottomNav from '../components/BottomNav'
import HeaderActions from '../components/HelpCentre'
import Icon from '../components/Icon'
import { Avatar, PrototypeTag } from '../components/ui'

// Driver home — plain words, big tiles, one obvious next action.
// No "PRS / docket / run sheet" jargon here: "Pickup List" and "My Pickups".

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

// Parcel count is often unknown at booking and weight is only an estimate, so
// neither is a headline number: weight shows as "~120 kg", parcels only when known.
const today = () => new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })
const parcels = (p) => p.packagesCount ?? p.packagesEstimate
const parcelWord = (n) => (n === 1 ? 'parcel' : 'parcels')
const weightText = (p) => (p.estWeightKg ? `~${p.estWeightKg} kg` : null)
const loadText = (p) => [parcels(p) ? `${parcels(p)} ${parcelWord(parcels(p))}` : null, weightText(p)].filter(Boolean).join(' · ')

// Plain-language state for a pickup: label, dot colour, pill colour.
function plainStatus(p) {
  if (p.exception) return { label: 'Problem reported', dot: 'bg-red-500', pill: 'bg-red-50 text-red-700' }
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

function nextRouteFor(p) {
  if (p.status === PICKUP_STATUS.PENDING) return `/pickup/${p.id}/start`
  if (p.status === PICKUP_STATUS.DETAILS_PENDING) return `/pickup/${p.id}/details`
  if (p.status === PICKUP_STATUS.LABEL_PENDING) return `/pickup/${p.id}/print-labels`
  if (p.status === PICKUP_STATUS.SCANNING) return `/pickup/${p.id}/scan`
  return `/pickup/${p.id}`
}

function ctaLabel(p) {
  if (p.status === PICKUP_STATUS.PENDING) return 'Arrived at Pickup'
  if (p.status === PICKUP_STATUS.DETAILS_PENDING) return 'Add Parcel Details'
  if (p.status === PICKUP_STATUS.LABEL_PENDING) return 'Print Stickers'
  if (p.status === PICKUP_STATUS.SCANNING) return `Scan Parcels (${p.scannedCount}/${p.packagesCount})`
  return 'View Pickup'
}

function BigAction({ icon, children, href, onClick, ...rest }) {
  const cls = 'flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-100 text-[16px] font-semibold text-slate-800 active:bg-slate-200'
  return href
    ? <a href={href} className={cls} {...rest}><Icon name={icon} className="h-5 w-5" />{children}</a>
    : <button onClick={onClick} className={cls}><Icon name={icon} className="h-5 w-5" />{children}</button>
}

export default function Home() {
  const navigate = useNavigate()
  const drawer = useDrawer()
  const partner = getPartner()
  const prs = getActivePrs()
  const pickups = getPickups()
  const [tab, setTab] = useState('todo')
  const [bannerDismissed, setBannerDismissed] = useState(isPrsNotificationSeen())

  const topRow = (issueTo) => (
    <div className="flex items-center justify-between px-5 pt-2">
      <button onClick={() => drawer?.open()} className="flex min-w-0 items-center gap-3 text-left" aria-label="Open menu">
        <Avatar name={partner?.name} size="w-12 h-12" />
        <span className="min-w-0">
          <span className="block text-[14px] text-slate-500">{greeting()}<PrototypeTag role="Driver" /></span>
          <span className="block truncate text-[18px] font-semibold leading-tight text-slate-900">{partner?.name?.split(' ')[0] || 'Driver'}</span>
        </span>
      </button>
      <HeaderActions issueTo={issueTo} />
    </div>
  )

  if (!prs) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto">
          {topRow(null)}
          <h1 className="px-5 pt-5 text-[34px] font-bold leading-tight tracking-tight text-slate-900">My Pickups</h1>
          <div className="mx-5 mt-5 flex flex-col items-center rounded-3xl bg-white px-6 py-12 text-center shadow-card">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-100 text-slate-400"><Icon name="box" className="h-10 w-10" /></span>
            <p className="mt-5 text-[20px] font-semibold text-slate-900">No pickups yet</p>
            <p className="mt-2 text-[16px] leading-snug text-slate-500">Your pickups will show up here as soon as they are given to you.</p>
          </div>
        </div>
        <BottomNav />
      </div>
    )
  }

  const total = pickups.length
  const doneCount = pickups.filter(isPickupDone).length
  const left = total - doneCount
  const problems = pickups.filter((p) => p.exception).length
  const pct = total ? Math.round((doneCount / total) * 100) : 0

  const current = pickups.find((p) => !isPickupDone(p))
  const rest = pickups.filter((p) => p.id !== current?.id)
  const todo = rest.filter((p) => !isPickupDone(p))
  const done = rest.filter(isPickupDone)
  const shown = tab === 'todo' ? todo : done
  const readyForMiniHub = isReadyForMiniHub()
  const curStatus = current ? plainStatus(current) : null

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto pb-8">
        {topRow(current ? `/pickup/${current.id}/exception` : null)}

        {/* My Pickups — title + today's progress in one card */}
        <div className="mx-5 mt-5 rounded-3xl bg-white p-5 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-[28px] font-bold leading-none tracking-tight text-slate-900">My Pickups</h1>
              <p className="mt-1.5 text-[15px] text-slate-500">{today()}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="whitespace-nowrap text-[28px] font-bold leading-none tracking-tight text-slate-900">{doneCount}<span className="text-[18px] font-semibold text-slate-400"> / {total}</span></p>
              <p className="mt-1.5 text-[15px] font-medium text-emerald-600">done</p>
            </div>
          </div>
          <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-50 px-4 py-3">
              <p className="text-[13px] text-slate-500">Pickups left</p>
              <p className="mt-0.5 text-[20px] font-semibold text-slate-900">{left}</p>
            </div>
            <div className={`rounded-2xl px-4 py-3 ${problems ? 'bg-red-50' : 'bg-slate-50'}`}>
              <p className="text-[13px] text-slate-500">{problems ? 'Problems reported' : 'Next pickup at'}</p>
              <p className={`mt-0.5 text-[20px] font-semibold ${problems ? 'text-red-700' : 'text-slate-900'}`}>{problems || (current ? current.slot.split(' – ')[0] : '—')}</p>
            </div>
          </div>
        </div>

        {!bannerDismissed && (
          <div className="mx-5 mt-4 flex items-center gap-3 rounded-3xl bg-sky-50 p-4 ring-1 ring-sky-200">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700"><Icon name="bell" className="h-6 w-6" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-semibold text-slate-900">New pickups for you</span>
              <span className="block text-[14px] text-slate-600">{total} pickups · {prs.hubName}</span>
            </span>
            <button onClick={() => { markPrsNotificationSeen(); setBannerDismissed(true) }} aria-label="Dismiss" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 active:bg-sky-100"><Icon name="x" className="h-5 w-5" /></button>
          </div>
        )}

        {/* Next pickup */}
        {current && (
          <div className="mt-6 px-5">
            <div className="rounded-[28px] bg-white p-5 shadow-card ring-1 ring-black/[0.04]">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold uppercase tracking-[0.12em] text-brand-orange">Next pickup</span>
                <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[14px] font-semibold ${curStatus.pill}`}>
                  <span className={`h-2 w-2 rounded-full ${curStatus.dot}`} />{curStatus.label}
                </span>
              </div>

              <div className="mt-4 flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-navy text-[22px] font-bold text-white">{current.sequence}</span>
                <div className="min-w-0">
                  <p className="text-[24px] font-bold leading-tight tracking-tight text-slate-900">{current.client}</p>
                  <p className="mt-1.5 text-[16px] leading-snug text-slate-500">{current.address}</p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pastel-peach text-ink-peach"><Icon name="clock" className="h-6 w-6" /></span>
                  <span className="min-w-0">
                    <span className="block text-[14px] text-slate-500">Pickup time</span>
                    <span className="block whitespace-nowrap text-[18px] font-semibold leading-tight text-slate-900">{current.slot}</span>
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-pastel-blue text-ink-blue"><Icon name="box" className="h-6 w-6" /></span>
                  <span className="min-w-0">
                    <span className="block text-[14px] text-slate-500">Load</span>
                    <span className="block text-[18px] font-semibold leading-tight text-slate-900">{loadText(current) || 'Not known yet'}</span>
                  </span>
                </div>
              </div>

              <button onClick={() => navigate(nextRouteFor(current))} className="mt-6 flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] active:bg-brand-orange-dark">
                {ctaLabel(current)}<Icon name="chevronRight" className="h-6 w-6" />
              </button>
              <div className="mt-3 flex gap-3">
                <BigAction icon="phone" href={`tel:${current.consignor.phone}`}>Call {current.consignor.name.split(' ')[0]}</BigAction>
                <BigAction icon="navigate" href={`https://maps.google.com/?q=${encodeURIComponent(current.address + ', ' + current.city)}`} target="_blank" rel="noreferrer">Navigate</BigAction>
              </div>
            </div>
          </div>
        )}

        {!current && readyForMiniHub && (
          <div className="mt-7 px-5">
            <div className="rounded-[28px] bg-white p-6 text-center shadow-card">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Icon name="checkCircle" className="h-9 w-9" /></span>
              <p className="mt-4 text-[22px] font-bold text-slate-900">All pickups done!</p>
              <p className="mt-1 text-[16px] text-slate-500">Now drop all parcels at the hub.</p>
              <button onClick={() => navigate('/mini-hub-scan')} className="mt-5 flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white active:bg-brand-orange-dark">Drop at Hub<Icon name="chevronRight" className="h-6 w-6" /></button>
            </div>
          </div>
        )}

        {/* Pickup list */}
        <div className="mt-8 px-5">
          <h2 className="text-[22px] font-bold tracking-tight text-slate-900">Pickup List</h2>
          <p className="mb-3 mt-0.5 text-[15px] text-slate-500">{todo.length} more to go</p>

          <div className="flex rounded-2xl bg-slate-200/70 p-1">
            {[['todo', `To Do (${todo.length})`], ['done', `Done (${done.length})`]].map(([k, label]) => (
              <button key={k} onClick={() => setTab(k)} className={`h-12 flex-1 rounded-xl text-[16px] font-semibold transition ${tab === k ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500'}`}>{label}</button>
            ))}
          </div>

          {shown.length === 0 ? (
            <div className="mt-4 rounded-3xl bg-white px-6 py-10 text-center text-[16px] text-slate-500 shadow-card">
              {tab === 'todo' ? 'No more pickups. Great work!' : 'No pickups done yet.'}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {shown.map((p) => {
                const s = plainStatus(p)
                const isDone = isPickupDone(p)
                return (
                  <button key={p.id} onClick={() => navigate(`/pickup/${p.id}`)} className="block w-full rounded-3xl bg-white p-4 text-left shadow-card active:scale-[0.99] active:bg-slate-50">
                    <div className="flex items-center gap-4">
                      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[18px] font-bold ${isDone ? 'bg-emerald-50 text-emerald-600' : 'bg-brand-navy/10 text-brand-navy'}`}>
                        {isDone ? <Icon name="check" className="h-6 w-6" strokeWidth={2.5} /> : p.sequence}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[18px] font-semibold leading-tight text-slate-900">{p.client}</span>
                        <span className="mt-1 block text-[15px] text-slate-500">{p.slot}</span>
                      </span>
                      <Icon name="chevronRight" className="h-6 w-6 shrink-0 text-slate-300" />
                    </div>
                    <p className="mt-3 flex items-start gap-2 text-[15px] leading-snug text-slate-500">
                      <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><span className="line-clamp-2">{p.address}</span>
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[14px] font-semibold ${s.pill}`}>
                        <span className={`h-2 w-2 rounded-full ${s.dot}`} />{s.label}
                      </span>
                      <span className="text-[15px] font-medium text-slate-600">{loadText(p)}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
