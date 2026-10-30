import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPartner, logout, isPrimary } from '../data/session'
import { getPickups, isPickupDone } from '../data/prs'
import { getPartnerOverview } from './primary/shared'
import { getPartnerVehicles } from './primary/vehiclesMock'
import BottomNav from '../components/BottomNav'
import PrimaryNav from '../components/PrimaryNav'
import Icon from '../components/Icon'
import KycDoc from './primary/KycDoc'
import MenuButton from '../components/MenuButton'

// My Profile — peach header, stats card, grouped detail rows (same language as Home / Trips / Finance).
function Row({ icon, label, value, onClick, href, tag, wrap = false }) {
  const Tag = href ? 'a' : onClick ? 'button' : 'div'
  const interactive = href || onClick
  return (
    <Tag onClick={onClick} href={href} className={`flex w-full items-center gap-3.5 p-3.5 text-left ${interactive ? 'transition active:bg-slate-50' : ''}`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><Icon name={icon} className="h-5 w-5" strokeWidth={1.9} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-medium text-slate-500">{label}</span>
        <span className={`mt-0.5 block text-[15.5px] font-bold leading-snug text-brand-navy ${wrap ? '' : 'truncate'}`}>{value}</span>
      </span>
      {tag && <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-bold text-emerald-700">{tag}</span>}
      {interactive && !tag && <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" />}
    </Tag>
  )
}

// Compact label + value cell for dense info cards.
function Field({ label, value }) {
  return (
    <div className="min-w-0 flex-1 px-4 py-2.5">
      <p className="text-[11.5px] font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 break-words text-[14px] font-bold leading-snug text-brand-navy">{value}</p>
    </div>
  )
}

function Group({ title, children }) {
  return (
    <section className="mt-7" style={{ animation: 'scan-rise .5s .15s cubic-bezier(.2,.8,.3,1) both' }}>
      <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">{title}</h2>
      <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">{children}</div>
    </section>
  )
}

export default function Profile() {
  const partner = getPartner()
  const navigate = useNavigate()
  const primary = isPrimary()
  const [doc, setDoc] = useState(null)

  function handleLogout() {
    logout()
    navigate('/login')
  }

  let stats
  if (primary) {
    const o = getPartnerOverview(partner.partnerId)
    stats = [
      { label: 'Drivers', value: o.drivers.length },
      { label: 'Vehicles', value: getPartnerVehicles(partner.partnerId, o.drivers).length },
    ]
  } else {
    const mine = getPickups()
    stats = [
      { label: 'Pickups done', value: mine.filter(isPickupDone).length },
      { label: 'Packages scanned', value: mine.reduce((s, p) => s + p.scannedCount, 0) },
      { label: 'Problems', value: mine.filter((p) => p.exception).length },
    ]
  }

  const statsCard = (
<div className="-mt-9 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_16px_34px_-14px_rgba(168,55,16,.35)]" style={{ animation: 'scan-rise .5s cubic-bezier(.2,.8,.3,1) both' }}>
            {primary && <p className="border-b border-slate-100 px-4 py-2.5 text-[13px] font-extrabold tracking-tight text-slate-500">My Fleet</p>}
            <div className="flex divide-x divide-slate-100">
              {stats.map((s) => (
                <div key={s.label} className="flex-1 py-3.5 text-center">
                  <p className="text-[22px] font-extrabold leading-none tracking-tight">{s.value}</p>
                  <p className="mt-1 text-[12px] font-medium text-slate-500">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
  )

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className={`relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 ${primary ? 'pb-12' : 'pb-16'} pt-2`}>
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center justify-between">
            {primary ? <button onClick={() => navigate(-1)} aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button> : <MenuButton />}
            <h1 className="text-[17px] font-extrabold tracking-tight">My Profile</h1>
            <span className="w-11" />
          </div>
          <div className="relative mt-4 flex items-center gap-4">
            <span className="relative shrink-0">
              <span className="flex h-[68px] w-[68px] items-center justify-center rounded-[22px] bg-gradient-to-br from-brand-orange-light to-brand-orange text-[28px] font-bold text-white shadow-[0_12px_24px_-10px_rgba(217,79,28,.7)]">{partner?.name?.[0]}</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-emerald-500 ring-[3px] ring-white" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[22px] font-extrabold leading-tight tracking-tight">{partner?.name}</p>
              <p className="truncate text-[13.5px] text-slate-500">{partner?.org}</p>
              <span className="mt-1.5 inline-flex rounded-full bg-white px-3 py-1 text-[11.5px] font-bold text-brand-orange-dark shadow-soft ring-1 ring-orange-100">{primary ? 'User Label: Primary' : `Driver · ${partner?.vehicle}`}</span>
            </div>
          </div>
        </div>

        <div className="relative -mt-7 rounded-t-[32px] bg-white px-5 pb-8 pt-1">
          {!primary && statsCard}

          <section className="mt-7">
            <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">User Contacts</h2>
            <div className="flex divide-x divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
              {[['phone', 'Mobile', partner?.phone], ['mail', 'Email', partner?.email]].filter(([, , v]) => v).map(([icon, label, value]) => (
                <div key={label} className="min-w-0 flex-1 p-3.5">
                  <span className="flex items-center gap-1.5 text-[12px] font-medium text-slate-500"><Icon name={icon} className="h-4 w-4 text-brand-orange" strokeWidth={2} />{label}</span>
                  <span className="mt-1 block break-words text-[14.5px] font-bold leading-snug text-brand-navy">{value}</span>
                </div>
              ))}
            </div>
          </section>

          {primary ? (
            <>
              <section className="mt-7">
                <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">{partner?.org}</h2>
                <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
                  <Field label="Registered address" value="Plot 14, Sector 18, Udyog Vihar, Gurugram 122015" />
                  <div className="flex divide-x divide-slate-100">
                    <Field label="GSTIN" value="06AABCS1234F1Z5" />
                    <Field label="PAN" value="AABCS1234F" />
                  </div>
                  <button onClick={() => navigate('/partner-info')} className="flex w-full items-center gap-3 px-4 py-3 text-left transition active:bg-orange-50">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-brand-orange"><Icon name="info" className="h-[18px] w-[18px]" strokeWidth={2} /></span>
                    <span className="flex-1 text-[14.5px] font-bold text-brand-orange-dark">Partner Info</span>
                    <Icon name="chevronRight" className="h-5 w-5 text-brand-orange" strokeWidth={2.2} />
                  </button>
                </div>
              </section>
              <section className="mt-7">
                <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">Bank Details</h2>
                <div className="flex w-full items-center overflow-hidden rounded-3xl border border-slate-200/80 bg-white text-left shadow-soft">
                  <div className="min-w-0 flex-1 divide-y divide-slate-100">
                    <div className="flex divide-x divide-slate-100">
                      <Field label="Bank" value="HDFC Bank" />
                      <Field label="Account number" value="••••4821" />
                    </div>
                    <div className="flex divide-x divide-slate-100">
                      <Field label="Account holder" value={partner?.org} />
                      <Field label="IFSC" value="HDFC0001234" />
                    </div>
                  </div>
                </div>
              </section>
              <section className="mt-7">
                <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">KYC</h2>
                <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-soft">
                  {['PAN card', 'GST certificate', 'Aadhaar'].map((d) => (
                    <button key={d} onClick={() => setDoc(d)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition active:bg-slate-50">
                      <Icon name="checkCircle" className="h-5 w-5 shrink-0 text-emerald-500" strokeWidth={2} />
                      <span className="flex-1 text-[14.5px] font-bold text-brand-navy">{d}</span>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-bold text-emerald-700">Verified</span>
                      <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" />
                    </button>
                  ))}
                </div>
              </section>
              <section className="mt-7">
                <h2 className="mb-3 text-[20px] font-extrabold tracking-tight">My Fleet</h2>
                <button onClick={() => navigate('/drivers')} className="flex w-full items-center rounded-3xl border border-slate-200/80 bg-white p-1 text-left shadow-soft transition active:scale-[0.99]">
                  {stats.map((st) => (
                    <div key={st.label} className="flex-1 border-r border-slate-100 py-3 text-center last:border-0">
                      <p className="flex items-center justify-center gap-2 text-[24px] font-extrabold leading-none tracking-tight">
                        <Icon name={{ Drivers: 'driver', Vehicles: 'truck' }[st.label]} className="h-[22px] w-[22px] text-brand-orange" strokeWidth={1.9} />{st.value}
                      </p>
                      <p className="mt-1.5 text-[12px] font-medium text-slate-500">{st.label}</p>
                    </div>
                  ))}
                  <Icon name="chevronRight" className="mx-3 h-5 w-5 shrink-0 text-slate-300" />
                </button>
              </section>
            </>
          ) : (
            <>
              <Group title="Work">
                <Row icon="truck" label="Vehicle" value={partner?.vehicle} />
                <Row icon="warehouse" label="Partner" value={partner?.org} />
              </Group>
              <Group title="Settings">
                <Row icon="globe" label="Language" value="English" onClick={() => navigate('/language')} />
                <Row icon="bell" label="Notifications" value="Manage alerts" onClick={() => navigate('/notifications')} />
              </Group>
            </>
          )}


          <button onClick={handleLogout} className="mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-50 text-[15px] font-bold text-rose-600 ring-1 ring-slate-200 transition active:scale-[0.98] active:bg-slate-100">
            <Icon name="logout" className="h-5 w-5" strokeWidth={2} />
            Log out
          </button>
        </div>
      </div>
      {doc && <KycDoc doc={doc} org={partner?.org} name={partner?.name} onClose={() => setDoc(null)} />}
      {primary ? <PrimaryNav /> : <BottomNav />}
    </div>
  )
}
