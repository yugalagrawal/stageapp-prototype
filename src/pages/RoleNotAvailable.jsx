import { useNavigate } from 'react-router-dom'
import { getSession, logout } from '../data/session'
import { ROLE_LABELS } from '../data/directory'
import Icon from '../components/Icon'

export default function RoleNotAvailable() {
  const session = getSession()
  const navigate = useNavigate()

  function backToLogin() {
    logout()
    navigate('/login')
  }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col items-center justify-center bg-[#FBFAF8] px-8 pb-[22px] pt-[54px] text-center text-brand-navy">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-orange-50 text-brand-orange ring-8 ring-orange-50/60"><Icon name="info" className="h-9 w-9" strokeWidth={1.8} /></span>
      <h1 className="mt-6 text-[24px] font-extrabold leading-tight tracking-tight">{ROLE_LABELS[session?.role] || 'This'} experience isn't built yet</h1>
      <p className="mt-2 max-w-[300px] text-[14.5px] leading-snug text-slate-500">You're signed in as {session?.name} ({ROLE_LABELS[session?.role]}). The mobile prototype currently covers the Ground Partner pickup flow only.</p>
      <button onClick={backToLogin} className="mt-8 flex h-14 w-full max-w-[320px] items-center justify-center rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,.6)] transition active:scale-[.98]">Back to sign in</button>
    </div>
  )
}
