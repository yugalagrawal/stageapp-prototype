import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LANGUAGES, deviceLanguage, getLanguage, setLanguage } from '../data/stage'
import Icon from '../components/Icon'

// language_page.dart — "Choose Your Language", shown once after first sign-in and from the drawer.
export default function Language() {
  const navigate = useNavigate()
  const first = !getLanguage()
  const sel0 = getLanguage() || deviceLanguage()
  const [sel, setSel] = useState(getLanguage() || deviceLanguage())

  const list = [LANGUAGES.find((l) => l.code === sel0), ...LANGUAGES.filter((l) => l.code !== sel0)]

  function save() {
    setLanguage(sel)
    navigate('/home', { replace: true })
  }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col overflow-hidden bg-white pb-[22px] text-brand-navy">
      <div className="relative shrink-0 overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-6 pb-14 pt-[62px]">
        <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
        {[0, 1, 2].map((i) => (
          <span key={i} className="perm-ring pointer-events-none absolute left-1/2 top-[62%] -ml-[150px] -mt-[150px] h-[300px] w-[300px] rounded-full border border-brand-orange/25" style={{ animationDelay: `${i}s` }} />
        ))}
        {!first && (
          <button type="button" onClick={() => navigate(-1)} aria-label="Back" className="absolute left-5 top-[62px] flex h-8 w-8 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50">
            <Icon name="chevronLeft" className="h-4 w-4" strokeWidth={2.5} />
          </button>
        )}
        <div className="relative flex flex-col items-center text-center">
          <div className="perm-float flex h-[72px] w-[72px] items-center justify-center rounded-[24px] bg-gradient-to-br from-brand-orange-light to-brand-orange text-white shadow-[0_16px_34px_-10px_rgba(217,79,28,.7)]">
            <span className="text-[30px] font-bold leading-none">अ<span className="ml-0.5 text-[22px] opacity-90">A</span></span>
          </div>
          <h1 className="mt-4 text-[28px] font-extrabold leading-tight tracking-tight">{first ? 'Choose your language' : 'Change language'}</h1>
        </div>
      </div>

      <div className="relative -mt-7 flex min-h-0 flex-1 flex-col rounded-t-[32px] bg-white shadow-[0_-14px_30px_-12px_rgba(15,27,61,.25)]">
        <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-4 pt-6">
          <div className="grid grid-cols-2 gap-3">
            {list.map((l, i) => {
              const on = sel === l.code
              return (
                <button key={l.code} type="button" onClick={() => setSel(l.code)} className={`perm-slide relative rounded-2xl border px-4 py-4 text-left transition active:scale-[0.97] ${on ? 'border-brand-orange bg-orange-50 shadow-[0_8px_20px_-10px_rgba(217,79,28,.5)]' : 'border-slate-200 bg-white shadow-soft'}`} style={{ animationDelay: `${i * 0.04}s` }}>
                  <span className="block text-[21px] font-bold leading-tight">{l.native}</span>
                  <span className={`mt-1 block text-[12.5px] ${on ? 'text-brand-orange-dark' : 'text-slate-500'}`}>{l.english}</span>
                  <span className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full transition ${on ? 'bg-brand-orange text-white' : 'border-2 border-slate-200'}`}>
                    {on && <Icon name="check" className="h-3 w-3" strokeWidth={3.2} />}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="group relative mt-5 inline-block">
            <button type="button" className="flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-semibold text-slate-400 ring-1 ring-slate-200 hover:text-brand-orange focus:text-brand-orange"><Icon name="info" className="h-3.5 w-3.5" />Dev Note</button>
            <div className="pointer-events-none absolute bottom-8 left-0 z-20 w-[270px] rounded-xl bg-brand-navy p-3 text-[10px] leading-[1.5] text-white/80 opacity-0 shadow-xl transition group-hover:opacity-100 group-focus-within:opacity-100">
              <p className="font-semibold uppercase tracking-wider text-white">Dev note · language logic</p>
              <p className="mt-1.5"><b className="text-white">Default:</b> phone&rsquo;s language if supported; otherwise English. Pre-select it.</p>
              <p className="mt-1"><b className="text-white">Order:</b> pre-selected first, then by speakers: Hindi, English, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Punjabi.</p>
              <p className="mt-1"><b className="text-white">Display:</b> each language in its own script, English name below.</p>
            </div>
          </div>
        </div>
        <div className="px-6 pb-5 pt-2">
          <button type="button" onClick={save} className="flex w-full items-center justify-center rounded-2xl bg-brand-orange py-4 text-[16px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,.55)] transition active:scale-[.98]">Continue</button>
        </div>
      </div>
    </div>
  )
}
