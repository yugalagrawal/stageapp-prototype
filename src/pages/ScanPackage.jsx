import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getPickup, scanNextPackage, PICKUP_STATUS } from '../data/prs'
import { fmtDocket } from '../data/docketKit'
import Icon from '../components/Icon'
import Confetti from '../components/Confetti'

// Print Labels has already resolved the pack list for this docket. Each tap = "stick the label, then scan it":
// the viewfinder flashes, a label flies into its slot, the ring fills. The docket itself was raised earlier.
// Deterministic barcode bars from the pack id, so each label looks different.
function Barcode({ code, className = '' }) {
  let x = 0
  const bars = []
  const digits = String(code || '0000000000')
  for (let i = 0; i < 30; i++) {
    const d = Number(digits[i % digits.length]) || 0
    const w = 1 + ((d + i) % 3)
    if (i % 2 === 0) bars.push(<rect key={i} x={x} y="0" width={w} height="30" fill="#1A2B4A" />)
    x += w + (i % 2 === 0 ? 0 : 0.2)
  }
  return <svg viewBox={`0 0 ${x} 30`} preserveAspectRatio="none" className={className}>{bars}</svg>
}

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
  const [stage, setStage] = useState(() => (pickup && pickup.packs.some((x) => x.scanned && (pickup.scanSlot == null || x.docket === pickup.scanSlot)) ? 'scan' : 'stick')) // stick all labels once → then one tap per scan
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
  const next = mine.find((x) => !x.scanned)
  const scannedPacks = mine.filter((x) => x.scanned).reverse() // newest first

  function handleStuck() {
    if (busy || stage !== 'stick') return
    setStage('stuck')
    timers.current.push(setTimeout(() => setStage('scan'), 650))
  }

  function handleScan() {
    if (busy || remaining === 0 || stage !== 'scan') return
    setBusy(true)
    setFlash((n) => n + 1)
    const next = mine.find((x) => !x.scanned)
    const stockPending = !next.packId // stock sticker: serial is read by the scan
    setLast(stockPending ? null : next)
    timers.current.push(setTimeout(() => {
      const updated = scanNextPackage(id)
      if (stockPending) setLast({ packId: next.packId })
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
            {/* how-to loop: label floats in, sticks on the box, laser reads it */}
            {stage !== 'scan' && (
              <div className="absolute left-1/2 top-1/2 h-[150px] w-[230px] -translate-x-1/2 -translate-y-[44%]">
                {/* the stack of printed labels */}
                <div className="absolute left-1/2 top-0 -ml-[34px] h-[34px] w-[68px]">
                  {[2, 1, 0].map((k) => <span key={k} className="absolute h-[30px] w-[60px] rounded-md bg-white shadow-soft ring-1 ring-slate-300" style={{ left: k * 3, top: k * 3 }}><Barcode code="4820017351" className="mx-auto mt-1.5 h-[14px] w-[48px]" /></span>)}
                  <span className="absolute -right-3 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-orange px-1.5 text-[11px] font-extrabold text-white shadow">{total}</span>
                </div>
                {/* three boxes, each gets a label */}
                {[['multi-a', -74], ['multi-b', 0], ['multi-c', 74]].map(([anim, fx], i) => (
                  <div key={i} className="absolute top-[74px] h-[54px] w-[64px]" style={{ left: 83 + fx }}>
                    <span className="absolute inset-0 rounded-md border-2 border-[#C99F63] bg-[#E9C99B]" />
                    <span className="absolute left-1/2 top-0 h-[10px] w-[16px] -translate-x-1/2 bg-[#F3E3C4] ring-1 ring-[#C99F63]" />
                    {stage === 'stick' && <span className="absolute left-1/2 top-[22px] -ml-[22px] h-[22px] w-[44px] rounded border-2 border-dashed border-brand-orange" style={{ animation: 'how-target 1.4s ease-in-out infinite' }} />}
                    <span className="absolute left-1/2 top-[22px] -ml-[22px] h-[22px] w-[44px] overflow-hidden rounded bg-white shadow ring-1 ring-slate-300" style={{ '--fx': `${-fx}px`, animation: stage === 'stick' ? `${anim} 6s ease-out infinite` : undefined }}>
                      <Barcode code={`48200173${i}1`} className="mx-auto mt-[3px] h-[13px] w-[34px]" />
                    </span>
                    {stage === 'stuck' && <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow" style={{ animation: 'scan-pop .4s ease-out both' }}><Icon name="check" className="h-3 w-3" strokeWidth={3.6} /></span>}
                  </div>
                ))}
                <span className="absolute inset-x-0 bottom-0 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">{total} {total === 1 ? 'box' : 'boxes'}</span>
              </div>
            )}
            {stage === 'scan' && (
            <div key={`how${next?.packId ?? done}`} className="absolute left-1/2 top-1/2 h-[150px] w-[220px] -translate-x-1/2 -translate-y-[44%]">
              <svg viewBox="0 0 220 150" className="absolute inset-0 h-full w-full">
                <ellipse cx="110" cy="142" rx="86" ry="6" fill="#D94F1C" opacity=".12" />
                <rect x="14" y="22" width="192" height="114" rx="8" fill="#E9C99B" stroke="#C99F63" strokeWidth="2.5" />
                <path d="M14 46h192" stroke="#C99F63" strokeWidth="2" opacity=".7" />
                <rect x="92" y="22" width="36" height="24" fill="#F3E3C4" stroke="#C99F63" strokeWidth="1.5" />
                <path d="M26 122h30M26 112h18" stroke="#C99F63" strokeWidth="2.5" strokeLinecap="round" opacity=".6" />
              </svg>
              {/* where it goes (stick stage) */}
              {stage === 'stick' && <span className="absolute left-1/2 top-[86px] -ml-[54px] -mt-[29px] h-[58px] w-[108px] rounded-md border-2 border-dashed border-brand-orange" style={{ animation: 'how-target 1.4s ease-in-out infinite' }} />}
              {stage === 'stick' && <span className="absolute left-1/2 top-[132px] -ml-2.5 text-brand-orange" style={{ animation: 'how-arrow 1s ease-in-out infinite' }}><Icon name="chevronDown" className="h-5 w-5" strokeWidth={3} /></span>}
              {/* sticker */}
              <div key={`${next?.packId ?? done}${stage}`} className="absolute left-1/2 top-[86px] -ml-[52px] -mt-[27px] h-[54px] w-[104px]" style={{ animation: stage === 'stick' ? 'how-hover 1.6s ease-in-out infinite' : stage === 'stuck' ? 'how-stick .6s ease-out forwards' : 'scan-rise .35s ease-out' }}>
                <div className="relative h-full w-full overflow-hidden rounded-md bg-white px-2 pb-1 pt-1.5 shadow-[0_6px_14px_-4px_rgba(26,43,74,.45)] ring-1 ring-slate-300">
                  <Barcode code={next?.packId || '900000000'} className="h-[28px] w-full" />
                  <p className="mt-0.5 text-center text-[8px] font-bold tracking-[.12em] tabular-nums text-slate-600">{next?.packId ?? 'PRE-PRINTED'}</p>
                  {stage === 'scan' && <span className="absolute bottom-0 top-0 w-[3px] bg-emerald-400" style={{ animation: 'how-sweep 1.1s ease-in-out infinite alternate', boxShadow: '0 0 10px 2px rgba(16,185,129,.7)' }} />}
                </div>
              </div>
              {/* focus brackets round the sticker (scan stage) */}
              {stage === 'scan' && (
                <span className="pointer-events-none absolute left-1/2 top-[86px] -ml-[62px] -mt-[37px] h-[74px] w-[124px]" style={{ animation: 'how-focus 1.1s ease-in-out infinite' }}>
                  <span className="absolute left-0 top-0 h-4 w-4 rounded-tl-lg border-l-[3px] border-t-[3px] border-emerald-500" /><span className="absolute right-0 top-0 h-4 w-4 rounded-tr-lg border-r-[3px] border-t-[3px] border-emerald-500" />
                  <span className="absolute bottom-0 left-0 h-4 w-4 rounded-bl-lg border-b-[3px] border-l-[3px] border-emerald-500" /><span className="absolute bottom-0 right-0 h-4 w-4 rounded-br-lg border-b-[3px] border-r-[3px] border-emerald-500" />
                </span>
              )}
            </div>
            )}
            {/* count */}
            <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-white/90 py-1 pl-1.5 pr-3 shadow-soft ring-1 ring-orange-100">
              <svg viewBox="0 0 40 40" className="h-8 w-8 -rotate-90"><circle cx="20" cy="20" r="16" fill="none" stroke="#E2E8F0" strokeWidth="5" /><circle cx="20" cy="20" r="16" fill="none" stroke="#10B981" strokeWidth="5" strokeLinecap="round" strokeDasharray="100.5" strokeDashoffset={100.5 * (1 - pct)} style={{ transition: 'stroke-dashoffset .7s cubic-bezier(.3,.9,.3,1)' }} /></svg>
              <span key={done} className="text-[15px] font-extrabold tabular-nums" style={done ? { animation: 'scan-pop .45s ease-out' } : undefined}>{done}<span className="font-semibold text-slate-400"> / {total}</span></span>
            </div>
            {/* corner brackets, snap in on every scan */}
            <div key={`b${flash}`} className="pointer-events-none absolute inset-5" style={{ animation: flash ? 'scan-brackets .5s ease-out' : undefined }}>
              <span className={`${CORNER} left-0 top-0 rounded-tl-2xl border-l-[4px] border-t-[4px]`} />
              <span className={`${CORNER} right-0 top-0 rounded-tr-2xl border-r-[4px] border-t-[4px]`} />
              <span className={`${CORNER} bottom-0 left-0 rounded-bl-2xl border-b-[4px] border-l-[4px]`} />
              <span className={`${CORNER} bottom-0 right-0 rounded-br-2xl border-b-[4px] border-r-[4px]`} />
            </div>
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

          {remaining > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-2.5">
                <span className={`flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[14px] font-bold transition-all duration-300 ${stage === 'stick' ? 'bg-orange-50 text-brand-orange-dark ring-1 ring-orange-200' : 'bg-slate-50 text-slate-400'}`}><span className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] text-white ${stage === 'stick' ? 'bg-brand-orange' : 'bg-emerald-500'}`}>{stage === 'stick' ? 1 : <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3.4} />}</span>Stick on boxes</span>
                <Icon name="chevronRight" className="h-4 w-4 text-slate-300" strokeWidth={2.6} />
                <span className={`flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[14px] font-bold transition-all duration-300 ${stage === 'scan' ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-50 text-slate-400'}`}><span className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] text-white ${stage === 'scan' ? 'bg-emerald-500' : 'bg-slate-300'}`}>2</span>Scan them</span>
              </div>
              <p key={stage} className="text-center text-[17px] font-extrabold tracking-tight" style={{ animation: 'scan-rise .35s ease-out' }}>{stage === 'scan' ? (next && next.source === 'stock' ? 'Scan each sticker to read its serial' : 'Scan each label') : (next && next.source === 'stock' ? `Stick a pre-printed sticker on each of the ${total} boxes` : `Stick a label on each of the ${total} boxes`)} <span className="font-semibold text-slate-400">· {remaining} left</span></p>
            </div>
          ) : <p className="text-center text-[14.5px] font-semibold text-slate-500">Done</p>}

          {/* one pip per package */}
          <div className="flex flex-wrap justify-center gap-2">
            {mine.map((x, i) => (
              <span key={i} className={`relative flex h-8 w-8 items-center justify-center rounded-full text-[11.5px] font-extrabold tabular-nums transition-colors duration-300 ${x.scanned ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400 ring-1 ring-slate-200'}`} style={x.scanned && i === done - 1 ? { animation: 'scan-pop .5s ease-out' } : undefined}>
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
        {stage === 'scan' && remaining > 0
          ? <button type="button" onClick={handleScan} disabled={busy} className="flex h-16 w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(5,150,105,0.6)] transition active:scale-[.97] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"><Icon name="scan" className="h-6 w-6" strokeWidth={2.2} />Scan label</button>
          : <button type="button" onClick={handleStuck} disabled={busy || stage !== 'stick' || remaining === 0} className="flex h-16 w-full items-center justify-center gap-2.5 rounded-2xl bg-brand-orange text-[19px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.97] disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"><span className="flex flex-col items-center leading-tight"><span>{remaining > 0 ? 'Start scanning' : 'Done'}</span>{remaining > 0 && <span className="text-[12.5px] font-medium text-white/80">I’ve stuck all the stickers</span>}</span></button>}
      </div>
    </div>
  )
}
