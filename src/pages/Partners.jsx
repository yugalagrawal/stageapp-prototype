import { useState } from 'react'
import TopBar from '../components/TopBar'
import Icon from '../components/Icon'
import { getPartner } from '../data/session'
import { PARTNER_CHOICES, getCurrentPartner, setCurrentPartner } from '../data/stage'

const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
const initial = (name) => (name || '?').trim()[0].toUpperCase()

// driver_partners_page.dart — "My Partners" / "Choose Partner".
export default function Partners() {
  const me = getPartner()
  const [, force] = useState(0)
  const cur = getCurrentPartner(me?.org)
  const others = PARTNER_CHOICES(me?.org).filter((n) => n !== cur)
  const pick = (name) => { setCurrentPartner(name); force((n) => n + 1) }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-[#FBFAF8] pb-[22px] pt-[54px] text-brand-navy">
      <TopBar title="My Partners" subtitle="Whose pickups you work on" menu />
      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8 pt-1">
        {/* active partner */}
        <div className={`${CARD} border-brand-orange p-5 shadow-[0_16px_34px_-16px_rgba(249,115,22,.4)]`}>
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-orange text-[24px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(249,115,22,.7)]">{initial(cur)}</span>
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.1em] text-brand-orange-dark"><span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />Active</span>
              <p className="mt-1.5 truncate text-[21px] font-extrabold leading-tight tracking-tight">{cur}</p>
            </div>
          </div>
          <p className="mt-4 flex items-start gap-2 text-[13px] leading-snug text-slate-500"><Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />Your run sheets and pickups come from this partner.</p>
        </div>

        {/* switch */}
        {others.length > 0 && (
          <>
            <h2 className="mb-3 mt-7 text-[20px] font-extrabold tracking-tight">Switch to</h2>
            <div className="space-y-3">
              {others.map((name) => (
                <button key={name} onClick={() => pick(name)} className={`${CARD} flex w-full items-center gap-4 p-4 text-left transition active:scale-[.98] active:bg-slate-50`}>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-[20px] font-extrabold text-brand-orange">{initial(name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] font-extrabold leading-tight tracking-tight">{name}</span>
                    <span className="block text-[12.5px] text-slate-500">Tap to switch</span>
                  </span>
                  <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" strokeWidth={2.4} />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
