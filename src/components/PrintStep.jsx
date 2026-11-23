import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon'
import Confetti from './Confetti'
import LabelPreview from './LabelPreview'

// Printing comes before sticking: connect the Bluetooth printer, then print this docket's labels.
// The connected printer is remembered for the next docket.
let connected = null
const NEARBY = [
  { name: 'TSC TE244', tag: 'A1B2' },
  { name: 'Zebra ZD220', tag: '7F40' },
  { name: 'Bixolon SPP-R200', tag: 'C93D' },
]
const BT = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 7l10 10-5 5V2l5 5L7 17" /></svg>

export default function PrintStep({ count, slot, onDone, onTrouble, pouch }) {
  // searching | list | connecting | ready | printing | done | pouch | pouchPrinting | pouchDone  (pouch label: always 1, after the box labels)
  const [phase, setPhase] = useState(connected ? 'ready' : 'searching')
  const [printer, setPrinter] = useState(connected)
  const [n, setN] = useState(0)

  useEffect(() => {
    if (phase !== 'searching') return
    const t = setTimeout(() => setPhase('list'), 1800)
    return () => clearTimeout(t)
  }, [phase])
  useEffect(() => {
    if (phase !== 'printing') return
    if (n >= count) { const t = setTimeout(() => setPhase('done'), 600); return () => clearTimeout(t) }
    const t = setTimeout(() => setN((v) => v + 1), 650)
    return () => clearTimeout(t)
  }, [phase, n, count])

  useEffect(() => {
    if (phase !== 'pouchPrinting') return
    const t = setTimeout(() => setPhase('pouchDone'), 1600)
    return () => clearTimeout(t)
  }, [phase])

  function pick(p) {
    setPrinter(p); setPhase('connecting')
    setTimeout(() => { connected = p; setPhase('ready') }, 1500)
  }
  const print = () => { setN(0); setPhase('printing') }

  const btn = 'flex h-16 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(249,115,22,0.6)] transition active:scale-[.98]'
  const footer = phase === 'ready' ? <button type="button" onClick={print} className={btn}><Icon name="printer" className="h-6 w-6" strokeWidth={2.2} />Print {count} {count === 1 ? 'label' : 'labels'}</button>
    : phase === 'done' ? (pouch
      ? <button type="button" onClick={() => setPhase('pouch')} className={btn}>Print pouch label<Icon name="chevronRight" className="h-6 w-6" /></button>
      : <button type="button" onClick={onDone} className={btn}>Stick on boxes<Icon name="chevronRight" className="h-6 w-6" /></button>)
    : phase === 'pouch' ? <button type="button" onClick={() => setPhase('pouchPrinting')} className={btn}><Icon name="printer" className="h-6 w-6" strokeWidth={2.2} />Print pouch label</button>
    : phase === 'pouchPrinting' ? <button type="button" disabled className={`${btn} !bg-slate-200 !text-slate-400 !shadow-none`}>Printing pouch label…</button>
    : phase === 'pouchDone' ? <button type="button" onClick={onDone} className={btn}>Stick on boxes<Icon name="chevronRight" className="h-6 w-6" /></button>
    : phase === 'printing' ? <button type="button" disabled className={`${btn} !bg-slate-200 !text-slate-400 !shadow-none`}>Printing {Math.min(n + 1, count)} of {count}…</button>
    : null

  return (
    <>
      {/* connect */}
      {(phase === 'searching' || phase === 'list' || phase === 'connecting') && (
        <div className="space-y-4">
          <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
            {phase !== 'connecting' && [0, 1, 2].map((i) => <span key={i} className="absolute inset-0 rounded-full bg-sky-300/40" style={{ animation: `bt-wave 2.2s ${i * 0.7}s ease-out infinite` }} />)}
            <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-sky-500 text-white shadow-[0_14px_30px_-8px_rgba(14,165,233,.7)]" style={phase === 'connecting' ? { animation: 'scan-glow 1s ease-in-out infinite' } : undefined}>
              <span className="h-9 w-9">{BT}</span>
            </span>
          </div>
          <p className="text-center text-[15px] font-semibold text-slate-500">{phase === 'searching' ? 'Looking for printers nearby…' : phase === 'connecting' ? `Connecting to ${printer?.name}…` : 'Choose your printer'}</p>
          {phase === 'list' && (
            <div className="space-y-2.5">
              {NEARBY.map((p, i) => (
                <button key={p.tag} type="button" onClick={() => pick(p)} className="flex w-full items-center gap-3.5 rounded-3xl border border-slate-200/80 bg-white p-4 text-left shadow-soft transition active:scale-[.98] active:bg-slate-50" style={{ animation: `bt-item .4s ${i * 120}ms ease-out both` }}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600"><Icon name="printer" className="h-6 w-6" strokeWidth={2} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16.5px] font-extrabold leading-tight tracking-tight">{p.name}</span>
                    <span className="block text-[12.5px] tabular-nums text-slate-500">{p.tag}</span>
                  </span>
                  <Icon name="chevronRight" className="h-5 w-5 text-slate-300" strokeWidth={2.4} />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ready / printing / done */}
      {(phase === 'ready' || phase === 'printing' || phase === 'done') && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-sky-50 px-4 py-3 ring-1 ring-sky-100">
            <span className="h-5 w-5 text-sky-600">{BT}</span>
            <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold text-sky-900">{printer?.name} <span className="font-medium text-sky-700">· connected</span></span>
            <button type="button" onClick={() => { connected = null; setPrinter(null); setPhase('searching') }} className="shrink-0 text-[12.5px] font-bold text-sky-700 underline underline-offset-2">Change</button>
          </div>

          {/* printer + labels coming out */}
          <div className="relative mx-auto h-[250px] w-full max-w-[280px] overflow-hidden rounded-[28px] bg-[radial-gradient(90%_80%_at_50%_30%,#FFF7F0_0%,#FDE8D8_100%)] ring-1 ring-orange-100">
            <div className="absolute inset-x-0 top-5 z-10 flex justify-center" style={phase === 'printing' ? { animation: 'print-shake .25s linear infinite' } : undefined}>
              <svg viewBox="0 0 200 70" className="w-[190px]">
                <rect x="10" y="14" width="180" height="50" rx="14" fill="#1A2B4A" />
                <rect x="24" y="10" width="152" height="12" rx="6" fill="#243560" />
                <rect x="30" y="38" width="140" height="7" rx="3.5" fill="#0B1424" />
                <circle cx="172" cy="52" r="3.5" fill={phase === 'printing' ? '#FACC15' : '#10B981'} />
              </svg>
            </div>
            {Array.from({ length: count }, (_, i) => {
              const out = phase === 'done' || (phase === 'printing' && i < n) || (phase === 'printing' && i === n)
              if (!out) return null
              const shown = Math.min(i, 3)
              const ty = 90 + shown * 12
              return (
                <div key={i} className="absolute left-1/2 z-0 -ml-[46px] h-[58px] w-[92px] overflow-hidden rounded-md bg-white px-2 pt-1.5 shadow-[0_6px_14px_-4px_rgba(26,43,74,.35)] ring-1 ring-slate-300" style={{ top: 66, '--ty': `${ty - 66}px`, animation: `print-out .6s ease-out both`, zIndex: i }}>
                  <svg viewBox="0 0 60 30" preserveAspectRatio="none" className="h-[28px] w-full">{Array.from({ length: 20 }, (_, k) => k % 2 === 0 && <rect key={k} x={k * 3} y="0" width={1 + ((k + i) % 3) * 0.6} height="30" fill="#1A2B4A" />)}</svg>
                  <p className="mt-0.5 text-center text-[7px] font-bold tracking-[.1em] text-slate-600">LABEL {i + 1}</p>
                </div>
              )
            })}
            {phase === 'done' && <Confetti />}
          </div>

          <div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${(phase === 'done' ? count : n) / count * 100}%` }} /></div>
            <p className="mt-2 text-center text-[14.5px] font-semibold text-slate-500">{phase === 'ready' ? `${count} ${count === 1 ? 'label' : 'labels'} ready to print` : phase === 'printing' ? `Printing ${Math.min(n + 1, count)} of ${count}` : <span className="text-emerald-700">{count} {count === 1 ? 'label' : 'labels'} printed · now stick them on the boxes</span>}</p>
          </div>
          {phase === 'done' && <button type="button" onClick={print} className="block w-full text-center text-[13px] font-semibold text-slate-500 underline underline-offset-2">Reprint</button>}
        </div>
      )}
      {/* pouch label — one per docket, for the documents */}
      {(phase === 'pouch' || phase === 'pouchPrinting' || phase === 'pouchDone') && pouch && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-sky-50 px-4 py-3 ring-1 ring-sky-100">
            <span className="h-5 w-5 text-sky-600">{BT}</span>
            <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold text-sky-900">{printer?.name} <span className="font-medium text-sky-700">· connected</span></span>
          </div>
          <div className="relative mx-auto w-fit rounded-md bg-white shadow-[0_14px_30px_-14px_rgba(15,23,42,.35)] ring-1 ring-slate-200" style={phase === 'pouchPrinting' ? { animation: 'print-shake .25s linear infinite' } : { animation: 'scan-rise .45s ease-out both' }}>
            <LabelPreview kind="site" form="pouch" data={pouch} width={250} />
            {phase === 'pouchDone' && <Confetti />}
          </div>
          <p className="text-center text-[14.5px] font-semibold text-slate-500">{phase === 'pouchDone' ? <span className="text-emerald-700">Pouch label printed · put it on the documents</span> : phase === 'pouchPrinting' ? 'Printing pouch label…' : 'Pouch label · 1 for the documents'}</p>
        </div>
      )}
      {footer && slot && createPortal(footer, slot)}
    </>
  )
}
