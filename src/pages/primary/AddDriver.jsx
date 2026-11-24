import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPartner } from '../../data/session'
import { addDriver } from '../../data/directory'
import TopBar from '../../components/TopBar'
import PrimaryNav from '../../components/PrimaryNav'
import Icon from '../../components/Icon'
import { TextField } from '../../components/ui'

const EMPTY = { name: '', mobile: '', email: '', vehicle: '' }

export default function AddDriver() {
  const navigate = useNavigate()
  const me = getPartner()
  const [f, setF] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [added, setAdded] = useState(null)
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined, form: undefined }) }

  function submit() {
    const e = {}
    if (f.name.trim().length < 2) e.name = 'Enter the driver\'s full name'
    if (f.mobile.replace(/\D/g, '').slice(-10).length !== 10) e.mobile = 'Enter a 10-digit mobile number'
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Enter a valid email address'
    if (f.vehicle.trim().length < 5) e.vehicle = 'Enter the vehicle registration number'
    if (Object.keys(e).length) return setErrors(e)
    const res = addDriver(me.partnerId, f)
    if (res.error) return setErrors({ form: res.error })
    setAdded(res.account)
  }

  const shell = (inner) => (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-[#FBFAF8] pb-[22px] pt-[54px] text-brand-navy">
      {inner}
      <PrimaryNav fresh />
    </div>
  )
  const CARD = 'rounded-3xl border border-slate-200/80 bg-white shadow-soft'
  const cta = 'flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,.6)] transition active:scale-[.98]'

  if (added) {
    return shell(
      <>
        <TopBar title="Add driver" subtitle={me.org} back />
        <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8 pt-1">
          <div className={`${CARD} flex flex-col items-center px-6 pb-6 pt-9 text-center`}>
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60"><Icon name="check" className="h-8 w-8" strokeWidth={2.6} /></span>
            <p className="mt-4 text-[22px] font-extrabold tracking-tight">{added.name} added</p>
            <p className="mt-1 max-w-[270px] text-[13.5px] leading-snug text-slate-500">They can sign in now. LT starts assigning run sheets once they go on duty.</p>
            <div className="mt-5 w-full divide-y divide-slate-100 rounded-2xl bg-slate-50 text-left">
              {[['Mobile', added.mobile], ['Email', added.email], ['Vehicle', added.vehicle]].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-4 px-4 py-3"><span className="text-[13px] text-slate-500">{k}</span><span className="truncate text-[14px] font-bold">{v}</span></div>
              ))}
            </div>
          </div>
          <button onClick={() => navigate('/drivers')} className={`${cta} mt-6`}>Back to drivers<Icon name="chevronRight" className="h-5 w-5" /></button>
          <button onClick={() => { setF(EMPTY); setAdded(null) }} className="mt-2 flex h-12 w-full items-center justify-center rounded-2xl bg-white text-[15px] font-bold text-slate-800 ring-1 ring-slate-300 transition active:scale-[.98] active:bg-slate-50">Add another driver</button>
        </div>
      </>,
    )
  }

  return shell(
    <>
      <TopBar title="Add driver" subtitle={me.org} back />
      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8 pt-1">
        {/* who */}
        <div className={`${CARD} space-y-4 p-4`}>
          <div className="flex items-center gap-2.5"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-brand-orange"><Icon name="user" className="h-5 w-5" strokeWidth={2} /></span><p className="text-[16px] font-extrabold tracking-tight">Driver</p></div>
          <TextField label="Full name" placeholder="e.g. Rakesh Singh" autoComplete="off" value={f.name} onChange={set('name')} error={errors.name} />
          <TextField label="Mobile number" prefix="+91" inputMode="numeric" placeholder="10-digit mobile" value={f.mobile} onChange={set('mobile')} error={errors.mobile} />
          <TextField label="Email" type="email" autoCapitalize="none" placeholder="driver@company.com" value={f.email} onChange={set('email')} error={errors.email} />
        </div>

        {/* vehicle */}
        <div className={`${CARD} mt-4 space-y-4 p-4`}>
          <div className="flex items-center gap-2.5"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-brand-orange"><Icon name="truck" className="h-5 w-5" strokeWidth={2} /></span><p className="text-[16px] font-extrabold tracking-tight">Vehicle</p></div>
          <TextField label="Registration number" autoCapitalize="characters" placeholder="e.g. HR 55 AB 1234" value={f.vehicle} onChange={set('vehicle')} error={errors.vehicle} />
        </div>

        {errors.form && <p className="mt-4 rounded-2xl bg-red-50 p-3.5 text-[13.5px] font-medium text-red-700">{errors.form}</p>}
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-orange-50/70 p-3.5 text-[13px] leading-snug text-slate-600"><Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />The driver gets their own sign-in. LT assigns run sheets to them automatically while they are on duty.</p>

        <button onClick={submit} className={`${cta} mt-6`}>Add driver<Icon name="chevronRight" className="h-5 w-5" /></button>
      </div>
    </>,
  )
}
