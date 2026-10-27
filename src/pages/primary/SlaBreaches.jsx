import { useNavigate, useSearchParams } from 'react-router-dom'
import { getPartner } from '../../data/session'
import { isPickupDone } from '../../data/prs'
import Icon from '../../components/Icon'
import { getPartnerOverview } from './shared'
import { getDeliveryOverview } from './deliveryMock'
import { deliveryBreaches, diagnose, lateText, pickupBreaches } from './sla'

// Full screen behind "SLA breached": every late item, why it is late, and what the partner can do.
const REASON_ICON = { no_driver: 'userPlus', off_duty: 'swap', exception: 'alert', not_started: 'clock', delayed: 'clock' }

function Action({ icon, children, primary = false, href, onClick }) {
  const cls = `flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl text-[14px] font-semibold transition active:scale-[.97] ${primary ? 'bg-brand-orange text-white shadow-[0_8px_18px_-8px_rgba(217,79,28,.6)]' : 'bg-orange-50 text-brand-orange-dark'}`
  const inner = <><Icon name={icon} className="h-[17px] w-[17px]" strokeWidth={2} />{children}</>
  return href ? <a href={href} className={cls}>{inner}</a> : <button onClick={onClick} className={cls}>{inner}</button>
}

export default function SlaBreaches() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const deliveries = params.get('mode') === 'deliveries'
  const me = getPartner()
  const o = deliveries ? getDeliveryOverview(me.partnerId) : getPartnerOverview(me.partnerId)
  const items = deliveries ? deliveryBreaches(o.prsList, o.drivers) : pickupBreaches(o.prsList, o.drivers, isPickupDone)
  const noun = deliveries ? 'delivery' : 'pickup'
  // One card per run sheet (a reported problem on a single pickup gets its own card).
  const groups = Object.values(items.reduce((m, b) => {
    const k = b.exception ? b.id : b.runId
    ;(m[k] ||= []).push(b)
    return m
  }, {}))
  const toRun = (id) => (deliveries ? navigate('/prs') : navigate(`/prs/${id}`)) // delivery run sheets: screen not built yet

  function actions(b, d) {
    const call = b.driver && <Action key="cd" icon="phone" href={`tel:${b.driver.mobile}`} primary={d.kind === 'exception' || d.kind === 'delayed' || d.kind === 'not_started'}>Call driver</Action>
    switch (d.kind) {
      case 'no_driver': return [<Action key="a" icon="userPlus" primary onClick={() => toRun(b.runId)}>Assign driver</Action>, <Action key="v" icon="truck" onClick={() => navigate('/home')}>Use idle vehicle</Action>]
      case 'off_duty': return [<Action key="c" icon="swap" primary onClick={() => toRun(b.runId)}>Change driver</Action>, call]
      case 'exception': return [call, b.clientPhone && <Action key="cc" icon="phone" href={`tel:${b.clientPhone.replace(/\s/g, '')}`}>Call client</Action>]
      case 'not_started': return [call, <Action key="c" icon="swap" onClick={() => toRun(b.runId)}>Change driver</Action>]
      default: return [call, <Action key="m" icon="swap" onClick={() => toRun(b.runId)}>Reassign</Action>]
    }
  }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <button onClick={() => navigate(-1)} aria-label="Back" className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <div className="relative mt-4 flex items-center gap-3">
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-50 text-rose-500 ring-1 ring-rose-200"><span className="absolute inset-0 animate-ping rounded-2xl bg-rose-300 opacity-40" /><Icon name="alert" className="relative h-6 w-6" strokeWidth={2.1} /></span>
            <div>
              <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">SLA breached</h1>
              <p className="text-[13px] font-medium text-slate-500">{items.length} {items.length === 1 ? noun : deliveries ? 'deliveries' : 'pickups'} late{items[0] ? ` · longest ${lateText(items[0].lateMin).replace(' late', '')}` : ''}</p>
            </div>
          </div>
        </div>

        <div className="relative -mt-6 space-y-3 rounded-t-[32px] bg-white px-5 pb-10 pt-6">
          {items.length === 0 && <p className="rounded-3xl bg-emerald-50 p-6 text-center text-[15px] font-semibold text-emerald-700">No SLA breaches</p>}
          {groups.map((g) => {
            const b = g[0]
            const d = diagnose(b)
            return (
              <div key={b.id} className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[17px] font-extrabold leading-tight tracking-tight">{b.runId}</p>
                    <p className="mt-0.5 truncate text-[12.5px] text-slate-500">{b.driver ? `${b.driver.name} · ${b.driver.vehicle}` : 'No driver yet'}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-bold text-rose-600">{g.length} late</span>
                </div>

                <div className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-100">
                  {g.map((x) => (
                    <div key={x.id} className="flex items-center gap-3 px-3.5 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14.5px] font-bold leading-tight">{x.client}</p>
                        <p className="text-[12px] text-slate-500">Slot {x.slot}</p>
                      </div>
                      <span className="shrink-0 text-[12.5px] font-bold text-rose-600">{lateText(x.lateMin)}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center gap-2.5 rounded-2xl bg-slate-50 px-3.5 py-3">
                  <Icon name={REASON_ICON[d.kind]} className="h-[18px] w-[18px] shrink-0 text-rose-500" strokeWidth={2} />
                  <p className="text-[13.5px] font-semibold leading-snug text-slate-700">{d.reason}</p>
                </div>

                <div className="mt-3 flex gap-2.5">{actions(b, d).filter(Boolean)}</div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
