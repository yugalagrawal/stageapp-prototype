// Pickups | Deliveries | Long Haul switch used under the peach header. `counts` = urgent items per side.
const TABS = [['pickups', 'Pickups'], ['deliveries', 'Deliveries'], ['longhaul', 'Long Haul']]

export default function ModeSwitch({ mode, onChange, counts = {}, fresh = true }) {
  return (
    <div className={`relative flex rounded-2xl bg-white/70 p-1 ring-1 ${fresh ? 'ring-[#EBE7E2]' : 'ring-orange-100'} backdrop-blur`}>
      {TABS.map(([k, label]) => {
        const n = counts[k] || 0
        return (
          <button key={k} onClick={() => onChange(k)} className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13.5px] font-bold transition ${mode === k ? (fresh ? 'bg-[#FDEBDD] text-[#C2410C]' : 'bg-brand-orange text-white shadow-[0_8px_18px_-8px_rgba(249,115,22,.7)]') : 'text-slate-500'}`}>
            {label}
            {n > 0 && <span className={`flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${mode === k ? (fresh ? 'bg-[#F97316] text-white' : 'bg-white text-rose-600') : 'bg-rose-500 text-white'}`}>{n}</span>}
          </button>
        )
      })}
    </div>
  )
}
