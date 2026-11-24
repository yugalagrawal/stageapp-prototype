// Circular progress used on summary cards (same ring as Home / PRS detail).
export default function Ring({ pct }) {
  const r = 28
  const c = 2 * Math.PI * r
  return (
    <div className="relative h-[72px] w-[72px] shrink-0">
      <svg viewBox="0 0 72 72" className="h-[72px] w-[72px] -rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" strokeWidth="8" className="stroke-orange-100" />
        <circle cx="36" cy="36" r={r} fill="none" strokeWidth="8" strokeLinecap="round" className="stroke-brand-orange transition-all" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[17px] font-extrabold tracking-tight">{pct}<span className="text-[10px] font-semibold text-slate-400">%</span></span>
    </div>
  )
}
