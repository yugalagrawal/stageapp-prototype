import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getPickup, scanNextPackage, PICKUP_STATUS } from '../data/prs'
import { fmtDocket } from '../data/docketKit'
import Icon from '../components/Icon'
import Confetti from '../components/Confetti'

// Print Labels has already resolved the pack list for this docket. Each tap = "stick the label, then scan it":
// the viewfinder flashes, a label flies into its slot, the ring fills. The docket itself was raised earlier.
const CIRCENCE = 339.3
const CORNER = 'absolute h-7 w-7 border-brand-orange'

export default function ScanPackage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const pickup = getPickup(id)
  const [, bump] = useState(0)
  const [busy, setBusy] = useState(false)
  const [flash, setFlash] = useState(0) // changes on every scan → restarts the CSS animations
  const [last, setLast] = useState(null) // the pack just scanned (label that flies up)
  const [win, setWin] = useState(false)
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  if (!pickup) return null

  const slot = pickup.scanSlot ?? null
  const mine = pickup.packs.filter((x) => slot === null || x.docket === slot)
  const total = mine.length
  const done = mine.filter((x) => x.scanned).length
  const remaining = total - done
  const dk = slot !== null ? pickup.dockets?.[slot] : null
  const docketNo = dk ? dk.docketNumber : pickup.docketNumber
  const scannedPacks = mine.filter((x) => x.scanned).reverse() // newest first

  function handleScan() {
    if (busy || remaining === 0) return
    setBusy(true)
    setFlash((n) => n + 1)
    const next = mine.find((x) => !x.scanned)
    setLast(next)
    timers.current.push(setTimeout(() => {
      const updated = scanNextPackage(id)
      bump((n) => n + 1)
      const finished = updated.status === PICKUP_STATUS.PICKED_UP || updated.status === PICKUP_STATUS.LABEL_PENDING
      if (finished) {
        setWin(true)
        timers.current.push(setTimeout(() => navigate(updated.status === PICKUP_STATUS.PICKED_UP ? `/pickup/${id}/docket` : `/pickup/${id}/labelling`, { replace: true }), 1500))
      } else setBusy(false)
    }, 520))
  }

  const pct = total ? done / total : 0
  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-12 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center gap-3">
            <button type="button" onClick={() => navigate(-1)} aria-label="Back" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
            <div className="min-w-0">
              <h1 className="text-[24px] font-extrabold leading-tight tracking-tight">Scan stickers</h1>
              <p className="truncate text-[13px] font-medium text-slate-500">{pickup.id} · {pickup.client}</p>
            </div>
          </div>
          <div className="relative mt-4 flex items-center rounded-2xl bg-white px-4 py-2 shadow-soft ring-1 ring-slate-200/70">
            <span className="w-[72px] shrink-0 text-[13px] font-bold uppercase tracking-wider text-brand-orange-dark">{total} pkgs</span>
            <p className="flex-1 text-right text-[34px] font-extrabold leading-[37px] tracking-tight tabular-nums">{fmtDocket(docketNo)}</p>
          </div>
        </div>

        <div className="relative -mt-5 space-y-5 rounded-t-[28px] bg-white px-5 pb-6 pt-6">
          {/* viewfinder */}
          <div className="relative overflow-hidden rounded-[28px] bg-[radial-gradient(90%_80%_at_50%_30%,#FFF7F0_0%,#FDE8D8_100%)] ring-1 ring-orange-100" style={{ height: 250 }}>
            <div className="pointer-events-none absolute inset-0 opacity-[.35]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '18px 18px' }} />
            {/* ring + count */}
            <div className="absolute left-1/2 top-1/2 h-[170px] w-[170px] -translate-x-1/2 -translate-y-1/2">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                <circle cx="60" cy="60" r="54" fill="none" stroke="#fff" strokeWidth="9" />
                <circle cx="60" cy="60" r="54" fill="none" stroke="#10B981" strokeWidth="9" strokeLinecap="round" strokeDasharray={CIRCENCE} strokeDashoffset={CIRCENCE * (1 - pct)} style={{ transition: 'stroke-dashoffset .7s cubic-bezier(.3,.9,.3,1)' }} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span key={done} className="text-[52px] font-extrabold leading-none tracking-tight tabular-nums" style={done ? { animation: 'scan-pop .45s ease-out' } : undefined}>{done}</span>
                <span className="mt-0.5 text-[13px] font-bold uppercase tracking-wider text-slate-400">of {total}</span>
              </div>
              {!win && <span className="absolute inset-0 rounded-full" style={{ animation: 'scan-glow 2.4s ease-in-out infinite' }} />}
            </div>
            {/* corner brackets, snap in on every scan */}
            <div key={`b${flash}`} className="pointer-events-none absolute inset-5" style={{ animation: flash ? 'scan-brackets .5s ease-out' : undefined }}>
              <span className={`${CORNER} left-0 top-0 rounded-tl-2xl border-l-[4px] border-t-[4px]`} />
              <span className={`${CORNER} right-0 top-0 rounded-tr-2xl border-r-[4px] border-t-[4px]`} />
              <span className={`${CORNER} bottom-0 left-0 rounded-bl-2xl border-b-[4px] border-l-[4px]`} />
              <span className={`${CORNER} bottom-0 right-0 rounded-br-2xl border-b-[4px] border-r-[4px]`} />
            </div>
            {/* laser */}
            {!win && remaining > 0 && <span className="pointer-events-none absolute left-7 right-7 h-[3px] rounded-full bg-brand-orange shadow-[0_0_18px_4px_rgba(217,79,28,.45)]" style={{ animation: `scan-laser ${busy ? '.5s' : '1.8s'} ease-in-out infinite alternate` }} />}
            {/* flash + flying label */}
            {flash > 0 && <span key={`f${flash}`} className="pointer-events-none absolute inset-0 bg-white" style={{ animation: 'scan-flash .55s ease-out forwards' }} />}
            {last && <span key={`l${flash}`} className="pointer-events-none absolute bottom-5 left-1/2 z-10 flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[12px] font-extrabold tabular-nums shadow-[0_8px_20px_-6px_rgba(26,43,74,.45)] ring-1 ring-slate-200" style={{ animation: 'scan-fly .8s cubic-bezier(.3,.8,.3,1) forwards' }}><Icon name="tag" className="h-3.5 w-3.5 text-brand-orange" strokeWidth={2.4} />{last.packId}</span>}
            {win && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/85 backdrop-blur-[2px]" style={{ animation: 'perm-pop .35s ease-out' }}>
                <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_14px_30px_-8px_rgba(16,185,129,.7)]">
                  <span className="absolute inset-0 rounded-full bg-emerald-400" style={{ animation: 'scan-ping 1s ease-out infinite' }} />
                  <svg viewBox="0 0 24 24" className="relative h-10 w-10" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" strokeDasharray="34" style={{ animation: 'scan-tick .5s .15s ease-out both' }} /></svg>
                </span>
                <p className="mt-3 text-[19px] font-extrabold tracking-tight" style={{ animation: 'scan-rise .4s .2s both' }}>All stickers scanned</p>
                <Confetti />
              </div>
            )}
          </div>

          <p className="text-center text-[14.5px] font-semibold text-slate-500">{remaining > 0 ? <>Stick the label, then scan it · <span className="text-brand-navy">{remaining} left</span></> : 'Done'}</p>

          {/* one pip per package */}
          <div className="flex flex-wrap justify-center gap-2">
            {mine.map((x, i) => (
              <span key={x.packId} className={`relative flex h-8 w-8 items-center justify-center rounded-full text-[11.5px] font-extrabold tabular-nums transition-colors duration-300 ${x.scanned ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400 ring-1 ring-slate-200'}`} style={x.scanned && i === done - 1 ? { animation: 'scan-pop .5s ease-out' } : undefined}>
                {x.scanned ? <Icon name="check" className="h-4 w-4" strokeWidth={3.2} /> : i + 1}
                {x.scanned && i === done - 1 && <span className="absolute inset-0 rounded-full bg-emerald-400" style={{ animation: 'scan-ping .8s ease-out forwards' }} />}
              </span>
            ))}
          </div>

          {/* scanned list */}
          {scannedPacks.length > 0 && (
            <div>
              <h2 className="mb-3 text-[18px] font-extrabold tracking-tight">Scanned <span className="text-[14px] font-semibold text-slate-400">{done}</span></h2>
              <div className="space-y-2">
                {scannedPacks.map((pack) => (
                  <div key={pack.packId} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-soft" style={pack === scannedPacks[0] ? { animation: 'scan-row .45s ease-out' } : undefined}>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><Icon name="check" className="h-4 w-4" strokeWidth={3} /></span>
                    <p className="flex-1 text-[15px] font-bold tabular-nums">{pack.packId}</p>
                    <span className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold ${pack.source === 'stock' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>{pack.source === 'stock' ? 'Stock' : 'System'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
        <button type="button" onClick={handleScan} disabled={busy || remaining === 0} className="flex h-16 w-full items-center justify-center gap-2.5 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.97] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"><Icon name="scan" className="h-6 w-6" strokeWidth={2.2} />{remaining > 0 ? 'Scan next label' : 'Done'}</button>
      </div>
    </div>
  )
}
