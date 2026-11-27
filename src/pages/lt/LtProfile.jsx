import { useNavigate } from 'react-router-dom'
import { getSession, logout } from '../../data/session'
import { myModules } from '../../data/ltTeam'
import LtFrame, { CARD, GHOST } from '../../components/LtFrame'
import Icon from '../../components/Icon'

export default function LtProfile() {
  const s = getSession()
  const navigate = useNavigate()
  const rows = [['user', 'Role', s?.roleLabel], s?.hub && ['warehouse', 'Hub', s.hub], ['mail', 'Email', s?.email], s?.phone && ['phone', 'Mobile', s.phone]].filter(Boolean)
  return (
    <LtFrame title="Profile" subtitle="LT Team">
      <div className={`${CARD} flex items-center gap-4 p-4`}>
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-orange text-[22px] font-extrabold text-white">{s?.name?.[0]}</span>
        <div className="min-w-0"><p className="truncate text-[19px] font-extrabold leading-tight tracking-tight">{s?.name}</p><p className="text-[13px] font-medium text-slate-500">{s?.roleLabel}</p></div>
      </div>
      <div className={`${CARD} mt-4 divide-y divide-slate-100 overflow-hidden`}>
        {rows.map(([icon, label, value]) => (
          <div key={label} className="flex items-center gap-3.5 p-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><Icon name={icon} className="h-5 w-5" strokeWidth={1.9} /></span>
            <span className="min-w-0"><span className="block text-[12px] font-medium text-slate-500">{label}</span><span className="block truncate text-[15.5px] font-bold">{value}</span></span>
          </div>
        ))}
      </div>
      <div className={`${CARD} mt-4 p-4`}>
        <p className="text-[15px] font-extrabold tracking-tight">Your access</p>
        <p className="mt-0.5 text-[12.5px] text-slate-500">Set by the LT console. Ask your admin to change it.</p>
        <div className="mt-3 flex flex-wrap gap-2">{myModules().map((m) => <span key={m.key} className="rounded-full bg-slate-100 px-3 py-1.5 text-[12.5px] font-bold text-slate-700">{m.label}</span>)}</div>
      </div>
      <button onClick={() => { logout(); navigate('/login') }} className={`${GHOST} mt-5 !text-rose-600`}>Log out</button>
    </LtFrame>
  )
}
