import { useState } from 'react'
import { getPartner } from '../../data/session'
import { deleteTeam, getTeams, saveTeam } from '../../data/directory'
import { getDriversWithRuns } from './shared'
import TopBar from '../../components/TopBar'
import PrimaryNav from '../../components/PrimaryNav'
import Icon from '../../components/Icon'
import { Avatar, TextField } from '../../components/ui'

export default function Teams() {
  const me = getPartner()
  const [, force] = useState(0)
  const [editing, setEditing] = useState(null) // null | { id?, name, driverIds }
  const teams = getTeams(me.partnerId)
  const drivers = getDriversWithRuns(me.partnerId)
  const byId = Object.fromEntries(drivers.map((d) => [d.driverId, d]))

  function toggle(id) {
    const has = editing.driverIds.includes(id)
    setEditing({ ...editing, driverIds: has ? editing.driverIds.filter((x) => x !== id) : [...editing.driverIds, id] })
  }

  function save() {
    saveTeam(me.partnerId, editing)
    setEditing(null)
    force((n) => n + 1)
  }

  const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
  const cta = 'flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,.6)] transition active:scale-[.98]'
  const create = () => setEditing({ name: '', driverIds: [] })

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-[#FBFAF8] pb-[22px] pt-[54px] text-brand-navy">
      <TopBar title="Teams" subtitle="Group drivers by area or hub" menu right={teams.length > 0 && <button onClick={create} aria-label="Create team" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-orange text-white shadow-[0_8px_18px_-6px_rgba(249,115,22,.7)] transition active:scale-95"><Icon name="plus" className="h-5 w-5" strokeWidth={2.6} /></button>} />
      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8 pt-1">
        {teams.length === 0 ? (
          <div className={`${CARD} flex flex-col items-center px-6 py-12 text-center`}>
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-brand-orange ring-8 ring-orange-50/60"><Icon name="users" className="h-8 w-8" strokeWidth={1.8} /></span>
            <p className="mt-4 text-[20px] font-extrabold tracking-tight">No teams yet</p>
            <p className="mt-1 max-w-[260px] text-[13.5px] leading-snug text-slate-500">Create a team to group drivers by area, hub or shift.</p>
            <button onClick={create} className={`${cta} mt-6`}><Icon name="plus" className="h-5 w-5" strokeWidth={2.6} />Create team</button>
          </div>
        ) : (
          <div className="space-y-3">
            {teams.map((t) => {
              const members = t.driverIds.map((id) => byId[id]).filter(Boolean)
              const onDuty = members.filter((m) => m.onDuty).length
              const extra = members.length - 4
              return (
                <button key={t.id} onClick={() => setEditing({ id: t.id, name: t.name, driverIds: t.driverIds })} className={`${CARD} block w-full p-4 text-left transition active:scale-[.98] active:bg-slate-50`}>
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange"><Icon name="users" className="h-6 w-6" strokeWidth={2} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[18px] font-extrabold leading-tight tracking-tight">{t.name}</p>
                      <p className="mt-0.5 text-[13px] text-slate-500">{members.length} driver{members.length !== 1 ? 's' : ''}</p>
                    </div>
                    <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" strokeWidth={2.4} />
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                    <div className="flex items-center -space-x-2">
                      {members.slice(0, 4).map((m) => <span key={m.driverId} className="rounded-full ring-2 ring-white"><Avatar name={m.name} size="w-9 h-9" /></span>)}
                      {extra > 0 && <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-[12px] font-bold text-slate-600 ring-2 ring-white">+{extra}</span>}
                    </div>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-bold ${onDuty ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}><span className={`h-2 w-2 rounded-full ${onDuty ? 'bg-emerald-500' : 'bg-slate-400'}`} />{onDuty} on duty</span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {editing && (
        <div className="absolute inset-0 z-30 flex flex-col justify-end bg-slate-900/40">
          <button type="button" aria-label="Close" className="flex-1" onClick={() => setEditing(null)} />
          <div className="max-h-[88%] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-6 pt-3">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200" />
            <h2 className="text-[22px] font-extrabold tracking-tight">{editing.id ? 'Edit team' : 'New team'}</h2>
            <div className="mt-4"><TextField label="Team name" placeholder="e.g. Gurgaon North" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
            <div className="mb-2 mt-5 flex items-baseline justify-between"><p className="text-[14px] font-bold">Drivers</p><p className="text-[12.5px] font-medium text-slate-500">{editing.driverIds.length} selected</p></div>
            <div className="space-y-2.5">
              {drivers.map((d) => {
                const on = editing.driverIds.includes(d.driverId)
                return (
                  <button key={d.driverId} onClick={() => toggle(d.driverId)} className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition ${on ? 'border-brand-orange bg-orange-50/60' : 'border-slate-200 bg-white active:bg-slate-50'}`}>
                    <Avatar name={d.name} size="w-11 h-11" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15.5px] font-bold leading-tight">{d.name}</span>
                      <span className="block truncate text-[12.5px] text-slate-500">{d.vehicle}</span>
                    </span>
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 ${on ? 'border-brand-orange bg-brand-orange text-white' : 'border-slate-300'}`}>
                      {on && <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                )
              })}
            </div>
            <button disabled={editing.name.trim().length < 2 || editing.driverIds.length === 0} onClick={save} className={`${cta} mt-6 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none`}>{editing.id ? 'Save changes' : 'Create team'}</button>
            {editing.id && <button onClick={() => { deleteTeam(editing.id); setEditing(null); force((n) => n + 1) }} className="mt-1 h-11 w-full text-[14.5px] font-bold text-red-600">Delete team</button>}
            <button onClick={() => setEditing(null)} className="h-11 w-full text-[14.5px] font-bold text-slate-500">Cancel</button>
          </div>
        </div>
      )}
      <PrimaryNav fresh />
    </div>
  )
}
