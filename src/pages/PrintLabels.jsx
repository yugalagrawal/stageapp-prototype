import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getPickup, preparePacks, buildSystemPacks, buildStockPacks } from '../data/prs'
import { fmtDocket, MODE_LABEL } from '../data/docketKit'
import Icon from '../components/Icon'
import PrintStep from '../components/PrintStep'
import Barcode from '../components/Barcode'

const DEFAULT_STOCK_RANGE = '900000001'

function Choice({ icon, title, sub, onClick, i = 0 }) {
  return (
    <button
      onClick={onClick}
      style={{ animation: `scan-rise .45s ${150 + i * 110}ms cubic-bezier(.2,.8,.3,1) both` }}
      className="flex w-full items-center gap-3.5 rounded-3xl border border-slate-200/80 bg-white p-4 text-left shadow-soft transition active:scale-[.98] active:bg-slate-50"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange">
        <Icon name={icon} className="h-6 w-6" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-extrabold leading-tight tracking-tight">{title}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-slate-500">{sub}</span>
      </span>
      <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-slate-300" strokeWidth={2.4} />
    </button>
  )
}

const INPUT = 'h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-[15px] text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20'
const LABEL = 'mb-1.5 block text-[13px] font-medium text-slate-700'

// Implements the "Pickup sticker flows" reference, simplified to the
// choices/states that matter for this prototype (real print/PDF generation
// and an actual offline sync queue are out of scope):
//   Case 1 (infoCompleteness 'full')    — docket/labels effectively ready
//     before pickup; partner picks pre-print-at-office vs print-at-site,
//     then reconciles scanned-vs-printed count (same/less/more).
//   Case 2 (infoCompleteness 'minimal') — only consignor was known; partner
//     picks printer vs stock stickers on-site.
//   Case 3 (fallback, reachable from either case) — printer/system failed;
//     hand-fill stock stickers now, "sync" once back online.
// Whatever path is taken, it ends by calling preparePacks() with a concrete
// pack list, then moves on to Scan.
export default function PrintLabels() {
  const { id } = useParams()
  const navigate = useNavigate()
  const pickup = getPickup(id)
  const [qs] = useSearchParams()
  const slot = qs.get('docket') === null ? null : Number(qs.get('docket'))
  const dk = slot !== null ? pickup?.dockets?.[slot] : null // labelling one docket at a time
  const [step, setStep] = useState('choose') // choose | reconcile | print | fallback
  const [printPlace, setPrintPlace] = useState(null) // Case 1: 'office' | 'site'
  const [printedCount, setPrintedCount] = useState('')
  const [stockRangeStart, setStockRangeStart] = useState(DEFAULT_STOCK_RANGE)
  const [synced, setSynced] = useState(false)
  const [toPrint, setToPrint] = useState(null) // packs waiting for the Bluetooth printer
  const [footSlot, setFootSlot] = useState(null)

  if (!pickup) return null

  const expected = dk ? dk.packagesCount : pickup.packagesCount
  const family = dk ? String(dk.docketNumber) : pickup.awbFamily
  const isFullCase = pickup.infoCompleteness === 'full'

  function finish(packs) {
    preparePacks(id, packs, slot)
    navigate(`/pickup/${id}/scan`)
  }

  // Print at site / Printer: labels are printed over Bluetooth first, then stuck and scanned.
  function startPrint(packs) {
    if (!packs.some((x) => x.source === 'system')) return finish(packs) // all stock stickers: nothing to print
    setToPrint(packs); setStep('print')
  }

  function handlePrintedCountSubmit() {
    const go = printPlace === 'site' ? startPrint : finish // pre-printed at office: nothing to print now
    const printed = Number(printedCount) || 0
    if (printed === expected) {
      go(buildSystemPacks(family, expected))
    } else if (printed < expected) {
      // Same-labelled ones stick+scan as printed; the shortfall gets extra
      // stock stickers so scanning can still reach the real pack count.
      const extra = expected - printed
      go([
        ...buildSystemPacks(family, printed),
        ...buildStockPacks(null, extra),
      ])
    } else {
      // More printed than actually packed — void the unused ones in-app;
      // system total (packagesCount) is the truth, so only `expected` packs
      // are real.
      go(buildSystemPacks(family, expected))
    }
  }

  function handlePrinterConfirm() {
    startPrint(buildSystemPacks(family, expected))
  }

  function handleStockConfirm() {
    finish(buildStockPacks(null, expected)) // serials are captured by scanning each sticker
  }

  function handleFallbackSync() {
    setSynced(true)
  }

  function handleFallbackDone() {
    finish(buildStockPacks(stockRangeStart, expected, { linked: synced }))
  }

  const primary = 'flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange text-[17px] font-bold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,0.6)] transition active:scale-[.98]'
  const ghost = 'flex h-12 w-full items-center justify-center rounded-2xl bg-white text-[15px] font-bold text-slate-900 ring-1 ring-slate-300 transition active:scale-[.98] active:bg-slate-50'
  const tile = 'block rounded-2xl bg-slate-50 px-4 py-2.5 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-brand-orange'
  const tileLbl = 'block text-[10.5px] font-bold uppercase tracking-wider text-slate-400'
  const tileInp = 'w-full bg-transparent text-[26px] font-extrabold leading-tight tabular-nums outline-none'
  const note = 'rounded-xl px-3 py-2.5 text-[13px] font-medium'
  const back = () => (step === 'choose' ? navigate(-1) : setStep('choose'))
  const heading = step === 'choose' ? (isFullCase ? 'Where were the labels printed?' : 'How will you label the packages?') : step === 'reconcile' ? (printPlace === 'site' ? 'Labels to print' : 'Count the labels') : step === 'print' ? 'Print labels' : 'Printer or app down'

  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px] text-brand-navy">
      <div className="no-scrollbar flex-1 overflow-y-auto">
        <div className="relative overflow-hidden bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)] px-5 pb-9 pt-2">
          <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
          <div className="relative flex items-center gap-3">
            <button type="button" onClick={back} aria-label="Back" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50"><Icon name="chevronLeft" className="h-5 w-5" strokeWidth={2.4} /></button>
            <div className="min-w-0">
              <h1 className="text-[24px] font-extrabold leading-tight tracking-tight">Labels</h1>
              <p className="truncate text-[13px] font-medium text-slate-500">{pickup.id} · {pickup.client}</p>
            </div>
          </div>
          <div className="relative mt-4 flex items-center rounded-2xl bg-white px-4 py-2 shadow-soft ring-1 ring-slate-200/70">
            <span className="w-[72px] shrink-0 text-[13px] font-bold uppercase tracking-wider text-brand-orange-dark">{expected} pkgs</span>
            <p className="flex-1 text-right text-[34px] font-extrabold leading-[37px] tracking-tight tabular-nums">{fmtDocket(dk ? dk.docketNumber : pickup.docketNumber)}</p>
          </div>
        </div>

        <div className="relative -mt-5 space-y-3 rounded-t-[28px] bg-white px-5 pb-6 pt-5">
          <h2 className="text-[17px] font-extrabold tracking-tight">{heading}</h2>

          {step === 'choose' && isFullCase && (
            <>
              <Choice i={0} icon="printer" title="Pre-printed at office" sub="Printed before you left. Count packs against them." onClick={() => { setPrintPlace('office'); setPrintedCount(String(expected)); setStep('reconcile') }} />
              <Choice i={1} icon="pin" title="Print at site" sub="Count packs, confirm, then print, stick and scan." onClick={() => { setPrintPlace('site'); setPrintedCount(String(expected)); setStep('reconcile') }} />
            </>
          )}

          {step === 'choose' && !isFullCase && (
            <>
              <Choice i={0} icon="printer" title="Printer" sub="Collect details in-app, print, stick and scan all." onClick={handlePrinterConfirm} />
              <Choice i={1} icon="tag" title="Stock stickers" sub="Stick pre-printed ones. Serials are read when you scan." onClick={handleStockConfirm} />
            </>
          )}

          {step === 'reconcile' && (() => {
            const n = Number(printedCount) || 0
            const site = printPlace === 'site'
            const consignee = (dk?.consignee?.name || pickup.consignee?.name || '').split(',')[0]
            const city = dk?.consignee?.city || (dk?.consignee?.name || '').split(',').slice(1).join(',').trim()
            const mode = dk?.docket?.mode ? MODE_LABEL[dk.docket.mode] : ''
            const sample = buildSystemPacks(family, 1)[0].packId
            return (
              <>
                <p className="text-[13.5px] text-slate-500">{site ? 'One label for every package of this docket.' : 'Count the pre-printed labels you have with you.'}</p>
                {/* fanned label preview */}
                <div className="relative mx-auto mt-2 h-[200px] w-full max-w-[300px]" style={{ animation: 'scan-rise .45s ease-out both' }}>
                  {[2, 1].map((k) => <span key={k} className="absolute left-1/2 h-[150px] w-[250px] -translate-x-1/2 rounded-2xl bg-white shadow-soft ring-1 ring-slate-200" style={{ top: 14 - k * 7 + 0, transform: `translateX(-50%) rotate(${k % 2 ? 4 : -4}deg) translateY(${k * -2}px)`, opacity: n >= k + 1 ? 1 : .35 }} />)}
                  <div className="absolute left-1/2 top-[26px] h-[150px] w-[250px] -translate-x-1/2 overflow-hidden rounded-2xl bg-white p-3.5 shadow-[0_14px_30px_-12px_rgba(26,43,74,.45)] ring-1 ring-slate-300">
                    <div className="flex items-start justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-extrabold leading-tight tracking-tight">{consignee || 'Consignee'}</span>
                        <span className="block truncate text-[11.5px] text-slate-500">{city || ' '}</span>
                      </span>
                      <span className="shrink-0 rounded-md bg-orange-50 px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-brand-orange-dark">{mode || 'Docket'}</span>
                    </div>
                    <Barcode code={sample} className="mt-2.5 h-[44px] w-full" />
                    <div className="mt-1.5 flex items-end justify-between">
                      <span className="text-[11px] font-bold tabular-nums tracking-[.12em] text-slate-600">{sample}</span>
                      <span className="text-[12px] font-extrabold tabular-nums text-brand-navy">Box 1 <span className="font-semibold text-slate-400">of {expected}</span></span>
                    </div>
                  </div>
                  <span className="absolute right-3 top-0 flex h-9 min-w-9 items-center justify-center rounded-full bg-brand-orange px-2.5 text-[16px] font-extrabold tabular-nums text-white shadow-[0_8px_18px_-6px_rgba(217,79,28,.7)]">×{n}</span>
                </div>
                {/* how many */}
                <div className="flex items-center justify-between rounded-3xl border border-slate-200/80 bg-white p-4 shadow-soft">
                  <div>
                    <p className="text-[15px] font-bold">{site ? 'Labels to print' : 'Labels you have'}</p>
                    <p className="text-[13px] text-slate-500">{site ? 'One for every package of the docket' : <>Docket has <span className="font-extrabold text-brand-navy">{expected}</span> {expected === 1 ? 'package' : 'packages'}</>}</p>
                  </div>
                  {site ? <span className="text-[28px] font-extrabold tabular-nums">{expected}</span> : (
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setPrintedCount(String(Math.max(1, n - 1)))} disabled={n <= 1} aria-label="Fewer" className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-50 text-[22px] font-bold text-brand-orange-dark ring-1 ring-orange-100 transition active:scale-95 disabled:opacity-35">−</button>
                    <span className="w-8 text-center text-[28px] font-extrabold tabular-nums">{n}</span>
                    <button type="button" onClick={() => setPrintedCount(String(Math.min(site ? expected : 99, n + 1)))} disabled={site && n >= expected} aria-label="More" className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-orange text-[22px] font-bold text-white shadow-[0_6px_14px_-6px_rgba(217,79,28,.7)] transition active:scale-95 disabled:opacity-35">+</button>
                  </div>
                  )}
                </div>
                {n < expected && n > 0 && <p className={`${note} bg-amber-50 text-amber-800`}>{expected - n} short. {expected - n === 1 ? 'That one' : 'Those'} will use a pre-printed stock sticker.</p>}
                {n > expected && <p className={`${note} bg-sky-50 text-sky-800`}>More than the docket. Extra labels are voided; the system count ({expected}) stays.</p>}
              </>
            )
          })()}

          {step === 'fallback' && (
            <>
              <p className="text-[13px] text-slate-500">Hand-fill stock stickers and note the serial range on the leaf. Link them here once you're back online; the first hub reprints system stickers.</p>
              <label className={tile}>
                <span className={tileLbl}>Serial range on the leaf</span>
                <input inputMode="numeric" value={stockRangeStart} onChange={(e) => setStockRangeStart(e.target.value)} className={tileInp} />
              </label>
              {synced && <p className={`${note} bg-emerald-50 text-emerald-800`}>Linked. The first hub will reprint system stickers.</p>}
            </>
          )}

          {step === 'print' && footSlot && <PrintStep count={toPrint.filter((x) => x.source === 'system').length} slot={footSlot} onDone={() => finish(toPrint)} />}

          {step !== 'fallback' && step !== 'print' && (
            <button type="button" onClick={() => setStep('fallback')} className="block w-full pt-2 text-center text-[13px] font-semibold text-red-600 underline underline-offset-2">Printer or app failed at site</button>
          )}
        </div>
      </div>

      {step === 'print' && <div ref={setFootSlot} className="shrink-0 border-t border-slate-200 bg-white px-5 pb-3 pt-3" />}
      {(step === 'reconcile' || step === 'fallback') && (
        <div className="shrink-0 space-y-2 border-t border-slate-200 bg-white px-5 pb-3 pt-3">
          <button type="button" onClick={step === 'reconcile' ? handlePrintedCountSubmit : handleFallbackDone} className={primary}>{step === 'reconcile' && printPlace === 'site' ? 'Print labels' : 'Stick & scan'}<Icon name="chevronRight" className="h-5 w-5" /></button>
          {step === 'fallback' && !synced && <button type="button" onClick={handleFallbackSync} className={ghost}>Sync now (back online)</button>}
        </div>
      )}
    </div>
  )
}
