import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPartner } from '../../data/session'
import { getPartnerPrsList } from '../../data/prs'
import { getPartnerDrivers } from '../../data/directory'
import { useDrawer } from '../../context/DrawerContext'
import PrimaryNav from '../../components/PrimaryNav'
import HeaderActions from '../../components/HelpCentre'
import Icon from '../../components/Icon'
import PrsCard from './PrsCard'

const ORDER = { unassigned: 0, in_progress: 1, not_started: 2, completed: 3 }

export default function PrsList() {
  const navigate = useNavigate()
  const drawer = useDrawer()
  const me = getPartner()
  const [filter, setFilter] = useState('all')
  const list = getPartnerPrsList(me.partnerId).sort((a, b) => ORDER[a.state] - ORDER[b.state])
  const drivers = getPartnerDrivers(me.partnerId)
  const match = {
    all: () => true,
    ongoing: (r) => r.state === 'in_progress' || r.state === 'not_started',
    attention: (r) => r.state === 'unassigned' || r.exceptions > 0,
    completed: (r) => r.state === 'completed',
  }
  const FILTERS = [
    { key: 'all', label: 'All', icon: 'list', tone: 'bg-pastel-blue text-ink-blue' },
    { key: 'ongoing', label: 'Ongoing', icon: 'truck', tone: 'bg-pastel-peach text-ink-peach' },
    { key: 'attention', label: 'Needs Attention', icon: 'alert', tone: 'bg-rose-50 text-rose-500' },
    { key: 'completed', label: 'Completed', icon: 'checkCircle', tone: 'bg-pastel-mint text-ink-mint' },
  ].map((t) => ({ ...t, count: list.filter(match[t.key]).length }))
  const shown = list.filter(match[filter])
  const unassigned = list.filter((r) => r.state === 'unassigned').length

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#F7F8FC]">
      <div className="flex-1 overflow-y-auto pb-8">
        <div className="rounded-b-[36px] border-b border-slate-200/60 bg-gradient-to-br from-[#E8F0FF] via-white to-[#FFEFE3] pb-5">
          <div className="flex items-center justify-between px-5 pt-2">
            <button onClick={() => drawer?.open()} className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 active:bg-slate-50" aria-label="Open menu"><Icon name="menu" className="h-5 w-5" /></button>
            <HeaderActions />
          </div>
          <div className="mt-4 flex items-end justify-between gap-3 px-5">
            <div>
              <h1 className="text-[32px] font-bold leading-none tracking-tight text-slate-900">Run Sheets</h1>
              <p className="mt-2 text-[14px] text-slate-500">{list.length} assigned by LT today</p>
            </div>
            {unassigned > 0 && <span className="rounded-full bg-rose-50 px-3 py-1 text-[13px] font-semibold text-rose-600 ring-1 ring-rose-200">{unassigned} need a driver</span>}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 px-5">
            {FILTERS.map((t) => {
              const on = filter === t.key
              return (
                <button
                  key={t.key}
                  onClick={() => setFilter(t.key)}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition active:scale-[0.98] ${on ? 'border-brand-orange bg-white shadow-[0_8px_20px_-10px_rgba(217,79,28,0.6)] ring-1 ring-brand-orange' : 'border-slate-200/80 bg-white/70 backdrop-blur'}`}
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${t.tone}`}><Icon name={t.icon} className="h-5 w-5" /></span>
                  <span className="min-w-0">
                    <span className="block text-[22px] font-bold leading-none tracking-tight text-slate-900">{t.count}</span>
                    <span className={`mt-1 block truncate text-[13px] font-medium ${on ? 'text-brand-orange' : 'text-slate-500'}`}>{t.label}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-5 space-y-3 px-5">
          {shown.length === 0 ? (
            <div className="rounded-3xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-card">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-pastel-blue text-ink-blue"><Icon name="list" className="h-8 w-8" /></span>
              <p className="mt-4 text-[18px] font-semibold text-slate-900">No run sheets here</p>
              <p className="mt-1 text-[14px] text-slate-500">Try another filter above.</p>
            </div>
          ) : (
            shown.map((r) => <PrsCard key={r.id} prs={r} driver={drivers.find((d) => d.driverId === r.driverId)} onClick={() => navigate(`/prs/${r.id}`)} />)
          )}
        </div>
      </div>
      <PrimaryNav />
    </div>
  )
}
