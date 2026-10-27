import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import flowLogo from '../assets/flow-logo-light.svg'
import { finishPermissions, setPermissionResult } from '../data/permissions'

/* ---------- hero illustrations (rendered on navy) ---------- */

function Rings({ n = 3, color = 'rgba(217,79,28,.28)' }) {
  return [...Array(n)].map((_, i) => (
    <span key={i} className="perm-ring absolute left-1/2 top-[44%] -ml-[150px] -mt-[150px] h-[300px] w-[300px] rounded-full border"
      style={{ borderColor: color, animationDelay: `${i * 1}s` }} />
  ))
}

function Chip({ icon, children, className = '', delay = 0 }) {
  return (
    <div className={`perm-float absolute flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-[12px] font-semibold text-brand-navy shadow-[0_12px_28px_-10px_rgba(168,55,16,.35)] ring-1 ring-orange-100 ${className}`} style={{ animationDelay: `${delay}s` }}>
      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-orange/10 text-brand-orange"><Icon name={icon} className="h-3.5 w-3.5" strokeWidth={2.2} /></span>
      {children}
    </div>
  )
}

function LocationArt() {
  return (
    <>
      <Rings />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 300" fill="none">
        <path d="M60 240 C130 200 150 150 200 150 S290 90 345 70" stroke="rgba(217,79,28,.45)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="3 9" className="perm-dash" />
        <circle cx="60" cy="240" r="6" fill="#1A2B4A" /><circle cx="345" cy="70" r="6" fill="#D94F1C" />
      </svg>
      <div className="perm-float absolute left-1/2 top-[44%] -ml-[42px] -mt-[42px] flex h-[84px] w-[84px] items-center justify-center rounded-[28px] bg-gradient-to-br from-brand-orange-light to-brand-orange text-white shadow-[0_18px_40px_-8px_rgba(217,79,28,.8)]">
        <Icon name="pin" className="h-10 w-10" strokeWidth={2} />
      </div>
      <Chip icon="navigate" className="left-5 top-[58px]" delay={.4}>2.4 km away</Chip>
      <Chip icon="clock" className="bottom-[48px] right-4" delay={1}>ETA 12 min</Chip>
    </>
  )
}

function BellArt() {
  return (
    <>
      <Rings n={2} color="rgba(217,79,28,.2)" />
      <div className="absolute left-1/2 top-[30%] -ml-[46px] -mt-[46px] flex h-[92px] w-[92px] items-center justify-center rounded-[30px] bg-white shadow-[0_18px_40px_-10px_rgba(168,55,16,.45)] ring-1 ring-orange-100">
        <span className="perm-swing text-brand-orange"><Icon name="bell" className="h-11 w-11" strokeWidth={1.9} /></span>
        <span className="absolute -right-1.5 -top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-brand-orange text-[13px] font-bold text-white ring-4 ring-[#FDEBDD]">3</span>
      </div>
      <div className="perm-float absolute left-6 right-10 top-[46%] flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_12px_28px_-10px_rgba(168,55,16,.35)] ring-1 ring-orange-100" style={{ animationDelay: '.3s' }}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-orange text-white"><Icon name="list" className="h-4.5 w-4.5" /></span>
        <div className="min-w-0 text-brand-navy"><p className="text-[13px] font-bold leading-tight">New pickup assigned</p><p className="truncate text-[11px] text-slate-500">Sector 18, Noida · 6 pkgs</p></div>
        <span className="ml-auto text-[10px] text-slate-400">now</span>
      </div>
      <div className="perm-float absolute left-12 right-4 top-[64%] flex items-center gap-3 rounded-2xl bg-white/80 p-3 shadow-[0_12px_28px_-10px_rgba(168,55,16,.25)] ring-1 ring-orange-100" style={{ animationDelay: '1s' }}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white"><Icon name="checkCircle" className="h-4.5 w-4.5" /></span>
        <div className="text-brand-navy"><p className="text-[13px] font-bold leading-tight">Run sheet is ready</p><p className="text-[11px] text-slate-500">PRS-100 · 8 stops</p></div>
      </div>
    </>
  )
}

function CameraArt() {
  const bars = [3, 1, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3, 2, 1, 4, 1, 2]
  const corner = 'absolute h-7 w-7 border-brand-orange-light'
  return (
    <>
      <Rings n={2} color="rgba(217,79,28,.18)" />
      <div className="perm-float absolute left-1/2 top-[44%] -ml-[115px] -mt-[85px] h-[170px] w-[230px] rounded-3xl bg-white/70 ring-1 ring-orange-200 shadow-[0_18px_40px_-14px_rgba(168,55,16,.4)] backdrop-blur-sm">
        <span className={`${corner} left-3 top-3 rounded-tl-xl border-l-[3px] border-t-[3px]`} />
        <span className={`${corner} right-3 top-3 rounded-tr-xl border-r-[3px] border-t-[3px]`} />
        <span className={`${corner} bottom-3 left-3 rounded-bl-xl border-b-[3px] border-l-[3px]`} />
        <span className={`${corner} bottom-3 right-3 rounded-br-xl border-b-[3px] border-r-[3px]`} />
        <div className="absolute inset-x-9 inset-y-9 flex items-stretch justify-center gap-[3px] rounded-lg bg-white px-3 py-3 ring-1 ring-slate-200">
          {bars.map((w, i) => <span key={i} className="bg-brand-navy" style={{ width: w * 2.2 }} />)}
        </div>
        <span className="perm-scan absolute inset-x-6 h-[3px] rounded-full bg-brand-orange-light shadow-[0_0_14px_3px_rgba(244,116,59,.9)]" />
      </div>
      <Chip icon="checkCircle" className="bottom-[36px] left-5" delay={.5}>Docket scanned</Chip>
      <Chip icon="camera" className="right-5 top-[46px]" delay={1.1}>Proof photo</Chip>
    </>
  )
}

function BluetoothArt() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <span key={i} className="perm-wave absolute left-1/2 top-[44%] -ml-[75px] -mt-[75px] h-[150px] w-[150px] rounded-full border-2 border-brand-orange/25" style={{ animationDelay: `${i * .8}s` }} />
      ))}
      <div className="perm-float absolute left-1/2 top-[44%] -ml-[48px] -mt-[48px] flex h-[96px] w-[96px] items-center justify-center rounded-[30px] bg-white text-brand-navy shadow-[0_18px_40px_-10px_rgba(168,55,16,.45)] ring-1 ring-orange-100">
        <Icon name="printer" className="h-11 w-11 text-brand-orange" strokeWidth={1.7} />
        <span className="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-brand-navy ring-4 ring-[#FDEBDD]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 7l10 10-5 5V2l5 5L7 17" /></svg>
        </span>
      </div>
      <Chip icon="tag" className="left-5 top-[56px]" delay={.2}>Label printed</Chip>
      <Chip icon="checkCircle" className="bottom-[44px] right-5" delay={.9}>Printer connected</Chip>
    </>
  )
}

/* ---------- content ---------- */

const PERMS = [
  {
    id: 'location', art: LocationArt, tag: 'Essential', title: 'Know where you are',
    sub: 'FLOW uses your location to match pickups near you and keep customers updated on their shipment.',
    why: [['route', 'Pickups sorted by distance from you'], ['navigate', 'Live tracking while a trip is on'], ['clock', 'Accurate arrival times for customers']],
    cta: 'Allow location',
    prompt: { title: 'Allow “FLOW” to use your location?', body: 'Your location is used to assign nearby pickups and share live trip status.', buttons: [['Allow While Using App', true, true], ['Allow Once', true], ['Don’t Allow', false]], precise: true },
  },
  {
    id: 'notifications', art: BellArt, tag: 'Recommended', title: 'Never miss a pickup',
    sub: 'Get an instant alert when a new run sheet or pickup is assigned to you — even when the app is closed.',
    why: [['list', 'New run sheets & pickup requests'], ['users', 'Driver or vehicle changes'], ['alert', 'Exceptions that need your action']],
    cta: 'Turn on notifications',
    prompt: { title: '“FLOW” Would Like to Send You Notifications', body: 'Notifications may include alerts, sounds and icon badges. These can be configured in Settings.', buttons: [['Allow', true, true], ['Don’t Allow', false]] },
  },
  {
    id: 'camera', art: CameraArt, tag: 'Essential', title: 'Scan & capture',
    sub: 'The camera scans package barcodes and takes proof photos at pickup, so every docket stays accurate.',
    why: [['scan', 'Scan barcodes & AWB labels in a tap'], ['camera', 'Photo proof of pickup & damage'], ['checkCircle', 'Fewer mistakes, fewer disputes']],
    cta: 'Allow camera',
    prompt: { title: '“FLOW” Would Like to Access the Camera', body: 'Used to scan package barcodes and capture proof-of-pickup photos.', buttons: [['Don’t Allow', false], ['OK', true, true]] },
  },
  {
    id: 'bluetooth', art: BluetoothArt, tag: 'Optional', title: 'Connect your printer',
    sub: 'Pair with a Bluetooth label printer to print package labels right at the pickup point.',
    why: [['printer', 'Print labels on the spot'], ['tag', 'Works with thermal printers'], ['clock', 'Skip it now — set up any time']],
    cta: 'Allow Bluetooth',
    prompt: { title: '“FLOW” Would Like to Use Bluetooth', body: 'Used to find and connect to label printers near you.', buttons: [['Don’t Allow', false], ['OK', true, true]] },
  },
]

const TAG_STYLE = {
  Essential: 'bg-orange-50 text-brand-orange-dark ring-orange-200',
  Recommended: 'bg-sky-50 text-sky-700 ring-sky-200',
  Optional: 'bg-slate-100 text-slate-500 ring-slate-200',
}

/* ---------- native-style system prompt ---------- */

function NativePrompt({ prompt, onPick }) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/40 px-10 backdrop-blur-[2px]">
      <div className="perm-pop w-full overflow-hidden rounded-[22px] bg-[#F2F2F7]/95 text-center shadow-2xl">
        <div className="px-5 pb-4 pt-5">
          <p className="text-[17px] font-semibold leading-snug text-black">{prompt.title}</p>
          <p className="mt-1.5 text-[13px] leading-snug text-black/80">{prompt.body}</p>
          {prompt.precise && (
            <div className="mt-3 flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[13px] text-black">
              <span>Precise: <b className="font-semibold">On</b></span>
              <span className="h-[22px] w-[38px] rounded-full bg-[#34C759] p-0.5"><span className="ml-auto block h-[18px] w-[18px] rounded-full bg-white shadow" /></span>
            </div>
          )}
        </div>
        {prompt.buttons.map(([label, ok, bold]) => (
          <button key={label} type="button" onClick={() => onPick(ok)} className="block w-full border-t border-black/10 py-3 text-[17px] text-[#007AFF] active:bg-black/5">
            <span className={bold ? 'font-semibold' : ''}>{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ---------- screens ---------- */

function Progress({ step }) {
  return (
    <div className="flex gap-1.5">
      {PERMS.map((p, i) => (
        <span key={p.id} className="h-1 flex-1 overflow-hidden rounded-full bg-brand-navy/10">
          <span className={`block h-full rounded-full bg-brand-orange-light transition-all duration-500 ${i < step ? 'w-full' : i === step ? 'w-1/2' : 'w-0'}`} />
        </span>
      ))}
    </div>
  )
}

export default function Permissions() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [asking, setAsking] = useState(false)
  const n = PERMS.length
  const perm = PERMS[step]

  function answer(id, granted) {
    setPermissionResult(id, granted ? 'granted' : 'denied')
    setAsking(false)
    if (step + 1 >= n) done()
    else setStep((s) => s + 1)
  }
  function skip() { answer(perm.id, false) }
  function done() { finishPermissions(); navigate('/login', { replace: true }) }

  const shell = 'relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col overflow-hidden bg-white pb-[22px] text-brand-navy'
  const heroBg = 'relative bg-[radial-gradient(110%_80%_at_50%_0%,#FFFFFF_0%,#FFF3EA_45%,#FDE3D0_100%)]'

  /* permission step */
  const Art = perm.art
  return (
    <div className={shell}>
      <div className={`${heroBg} h-[400px] shrink-0 px-6 pt-[62px]`}>
        <div className="pointer-events-none absolute inset-0 opacity-[.12]" style={{ backgroundImage: 'radial-gradient(#D94F1C 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
        <div className="relative flex items-center gap-3">
          <button type="button" onClick={() => setStep((s) => s - 1)} aria-label="Back" className={`${step === 0 ? 'invisible ' : ''}flex h-8 w-8 items-center justify-center rounded-full bg-white text-brand-navy shadow-soft ring-1 ring-slate-200 active:bg-slate-50`}><Icon name="chevronLeft" className="h-4 w-4" strokeWidth={2.5} /></button>
          <div className="flex-1"><Progress step={step} /></div>
          <span className="w-8 text-right text-[12px] font-semibold tabular-nums text-slate-500">{step + 1}/{n}</span>
        </div>
        <div className="relative mt-4 flex flex-col items-center">
          {step === 0 && <p className="perm-slide mb-1.5 text-[12px] font-semibold uppercase tracking-[.16em] text-brand-orange-dark">Welcome to</p>}
          <img src={flowLogo} alt="FLOW by LetsTransport" className="h-[34px]" />
        </div>
        <div key={perm.id} className="perm-pop absolute inset-x-0 bottom-0 top-[138px]"><Art /></div>
      </div>

      <div key={perm.id} className="perm-slide -mt-6 flex min-h-0 flex-1 flex-col rounded-t-[32px] bg-white px-6 pt-6 shadow-[0_-14px_30px_-12px_rgba(15,27,61,.35)]">
        <span className={`self-start rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[.1em] ring-1 ${TAG_STYLE[perm.tag]}`}>{perm.tag}</span>
        <h1 className="mt-2.5 text-[26px] font-extrabold leading-tight tracking-tight">{perm.title}</h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-slate-500">{perm.sub}</p>
        <ul className="mt-4 space-y-2.5">
          {perm.why.map(([ic, text]) => (
            <li key={text} className="flex items-center gap-3 text-[14px] font-medium">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-brand-orange"><Icon name={ic} className="h-4 w-4" strokeWidth={2} /></span>{text}
            </li>
          ))}
        </ul>
        <div className="flex-1" />
        <div className="pb-5 pt-3">
          <button type="button" onClick={() => setAsking(true)} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-orange py-4 text-[16px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(217,79,28,.55)] transition active:scale-[.98]">{perm.cta}</button>
          <button type="button" onClick={skip} className="mt-1.5 w-full py-2.5 text-[14px] font-semibold text-slate-500 active:text-slate-700">{perm.tag === 'Optional' ? 'Skip for now' : 'Not now'}</button>
        </div>
      </div>

      {asking && <NativePrompt prompt={perm.prompt} onPick={(ok) => answer(perm.id, ok)} />}
    </div>
  )
}
