import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../../components/Icon'
import indiaShape from '../../data/indiaStatePaths.json'
import { AREAS } from './partnerData'

// Coverage map: India (Survey of India outline, same file as the console) with each State/UT
// coloured by the service(s) the partner covers there. One colour per service; a State with
// more than one service is striped in those colours.
const SERVICE = [
  { key: 'pickups', label: 'Pickups', color: '#D94F1C' },
  { key: 'deliveries', label: 'Deliveries', color: '#10B981' },
  { key: 'longhaul', label: 'Long Haul', color: '#8B5CF6' },
]
const COLOR = Object.fromEntries(SERVICE.map((s) => [s.key, s.color]))

// state -> { service key: pincodes }
const COVERAGE = {}
for (const g of AREAS) for (const i of g.items) (COVERAGE[i.name] ||= {})[g.key] = i.pincodes

export default function ServiceMap() {
  const navigate = useNavigate()
  const [on, setOn] = useState(new Set(SERVICE.map((s) => s.key)))
  const [sel, setSel] = useState(null)

  const active = (name) => SERVICE.map((s) => s.key).filter((k) => on.has(k) && COVERAGE[name]?.[k] != null)
  const combos = [...new Set(indiaShape.paths.map((p) => active(p.name).join('+')).filter((c) => c.includes('+')))]
  const toggle = (k) => setOn((cur) => { const n = new Set(cur); if (n.has(k)) n.delete(k); else n.add(k); return n })
  const states = Object.keys(COVERAGE)
  const picked = sel && COVERAGE[sel] ? sel : null

  const fillFor = (name) => {
    const a = active(name)
    if (!a.length) return '#F1F5F9'
    return a.length === 1 ? COLOR[a[0]] : `url(#mix-${a.join('+')})`
  }

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-8 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <button onClick={() => navigate(-1)} aria-label="Back" className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
          <h1 className="relative mt-4 text-[26px] font-extrabold leading-tight tracking-tight">Coverage map</h1>
          <p className="relative text-[13.5px] font-medium text-slate-500">{states.length} States/UTs covered</p>
        </div>

        <div className="relative -mt-5 rounded-t-[32px] bg-white px-5 pb-10 pt-5">
          <div className="flex gap-2">
            {SERVICE.map((s) => {
              const o = on.has(s.key)
              return (
                <button key={s.key} onClick={() => toggle(s.key)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-1 py-2.5 text-[13px] font-bold transition active:scale-95 ${o ? 'bg-white shadow-soft ring-2' : 'bg-slate-100 text-slate-400'}`} style={o ? { '--tw-ring-color': s.color } : undefined}>
                  <span className="h-3 w-3 rounded-full" style={{ background: o ? s.color : '#CBD5E1' }} />
                  <span className={o ? 'text-brand-navy' : ''}>{s.label}</span>
                </button>
              )
            })}
          </div>

          <div className="mt-4 rounded-3xl border border-slate-200/80 bg-slate-50/60 p-3" onClick={() => setSel(null)}>
            <svg viewBox={indiaShape.viewBox} className="h-auto w-full" role="img" aria-label="India coverage map">
              <defs>
                {combos.map((c) => {
                  const ks = c.split('+')
                  const w = 5
                  return (
                    <pattern key={c} id={`mix-${c}`} width={w * ks.length} height={w * ks.length} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                      {ks.map((k, i) => <rect key={k} x={i * w} y="0" width={w} height={w * ks.length} fill={COLOR[k]} />)}
                    </pattern>
                  )
                })}
              </defs>
              {indiaShape.paths.map((p) => {
                const covered = active(p.name).length > 0
                return (
                  <path
                    key={p.id}
                    d={p.d}
                    fill={fillFor(p.name)}
                    stroke={sel === p.name ? '#1A2B4A' : '#FFFFFF'}
                    strokeWidth={sel === p.name ? 2.4 : 0.9}
                    className={covered ? 'cursor-pointer' : ''}
                    onClick={(e) => { if (COVERAGE[p.name]) { e.stopPropagation(); setSel(sel === p.name ? null : p.name) } }}
                  />
                )
              })}
            </svg>
          </div>

          {picked ? (
            <div className="mt-4 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft">
              <p className="text-[17px] font-extrabold tracking-tight">{picked}</p>
              <div className="mt-3 space-y-2">
                {SERVICE.filter((s) => COVERAGE[picked][s.key] != null).map((s) => (
                  <div key={s.key} className="flex items-center gap-2.5 text-[14px]">
                    <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
                    <span className="flex-1 font-semibold">{s.label}</span>
                    <span className="font-extrabold">{COVERAGE[picked][s.key]}</span>
                    <span className="text-[12px] text-slate-500">pincodes</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-4 text-center text-[12.5px] font-medium text-slate-500">Tap a coloured State to see its pincodes · Striped = more than one service</p>
          )}
        </div>
      </div>
    </div>
  )
}
