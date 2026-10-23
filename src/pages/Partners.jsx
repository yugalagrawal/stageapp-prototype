import { useState } from 'react'
import TopBar from '../components/TopBar'
import Icon from '../components/Icon'
import { Chip } from '../components/ui'
import { getPartner } from '../data/session'
import { PARTNER_CHOICES, getCurrentPartner, setCurrentPartner } from '../data/stage'

// driver_partners_page.dart — "My Partners" / "Choose Partner".
export default function Partners() {
  const me = getPartner()
  const [, force] = useState(0)
  const cur = getCurrentPartner(me?.org)
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TopBar title="My Partners" subtitle="Choose Partner" menu />
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {PARTNER_CHOICES(me?.org).map((name) => (
          <button key={name} onClick={() => { setCurrentPartner(name); force((n) => n + 1) }} className={`flex w-full items-center gap-3 rounded-2xl border bg-white p-3.5 text-left ${cur === name ? 'border-brand-orange' : 'border-slate-200'}`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600"><Icon name="warehouse" /></span>
            <span className="flex-1 text-[15px] font-semibold text-slate-900">{name}</span>
            {cur === name && <Chip tone="info">Current Partner</Chip>}
          </button>
        ))}
      </div>
    </div>
  )
}
