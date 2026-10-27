import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../../components/Icon'

// Placeholder screen for features that are designed but not built yet: /coming-soon?title=…&text=…&icon=…
export default function ComingSoon() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const title = params.get('title') || 'This'
  const text = params.get('text') || 'We are working on it and it will be here soon.'
  const icon = params.get('icon') || 'rupee'
  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col overflow-hidden bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-8 text-center">
        <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
        {[0, 1, 2].map((i) => (
          <span key={i} className="perm-ring pointer-events-none absolute left-1/2 top-[42%] -ml-[150px] -mt-[150px] h-[300px] w-[300px] rounded-full border border-brand-orange/25" style={{ animationDelay: `${i}s` }} />
        ))}
        <button onClick={() => navigate(-1)} aria-label="Back" className="absolute left-5 top-[62px] flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>

        <span className="perm-float relative flex h-24 w-24 items-center justify-center rounded-[32px] bg-gradient-to-br from-brand-orange-light to-brand-orange text-white shadow-[0_20px_40px_-12px_rgba(217,79,28,.7)]"><Icon name={icon} className="h-11 w-11" strokeWidth={1.9} /></span>
        <span className="relative mt-6 rounded-full bg-white px-3.5 py-1.5 text-[11.5px] font-extrabold uppercase tracking-[0.14em] text-brand-orange-dark shadow-soft ring-1 ring-orange-100">Coming soon</span>
        <h1 className="relative mt-4 text-[30px] font-extrabold leading-tight tracking-tight">{title}</h1>
        <p className="relative mt-2.5 max-w-[280px] text-[15px] leading-relaxed text-slate-600">{text}</p>
      </div>
      <div className="px-6 pb-6 pt-5">
        <button onClick={() => navigate(-1)} className="flex h-[54px] w-full items-center justify-center rounded-2xl bg-brand-orange text-[16px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,.55)] transition active:scale-[.98]">Got it</button>
      </div>
    </div>
  )
}
