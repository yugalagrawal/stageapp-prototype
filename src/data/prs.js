// Mock data only — no backend. Mutations live in module state and reset on
// reload. Mirrors the desktop PTL-Console's PRS/pickup model (src/data/prs.js,
// src/data/pickups.js) just enough for this app's one use case: a single
// Partner, working through the one PRS (Pickup Run Sheet) currently assigned
// to them — only one PRS is ever assigned to a partner at a given time.
//
// A pickup's lifecycle here (terms match the desktop console's own
// PICKUP_STATUS_LABEL — "Picked Up"/"Reached Hub" — src/data/pickups.js):
//   PENDING          — not yet started
//   DETAILS_PENDING  — partner tapped "Start Pickup", on-site, needs to
//                      Create Docket: fill in consignee + actual/volumetric
//                      weight + final package count (everything optional
//                      back at booking time). Docket Status reads "Pending"
//                      the whole time this step is open.
//   LABEL_PENDING    — docket created (docketNumber assigned); partner still
//                      needs to resolve the Print Labels step (system print
//                      vs stock stickers vs the offline fallback — see the
//                      "Pickup sticker flows" reference) before any package
//                      can be scanned.
//   SCANNING         — labels resolved into a concrete `packs` list; partner
//                      is pasting a label on each package then scanning it,
//                      one by one, until every pack is scanned.
//   PICKED_UP        — every pack scanned. The docket already exists (it was
//                      raised back at Create Docket) — this step no longer
//                      creates anything, it just closes out the pickup.
//   REACHED_MINI_HUB — set once the partner has dropped off & scanned this
//                      pickup's packs at the assigned drop Mini Hub, after
//                      every pickup on the PRS reaches PICKED_UP.
//
// `exception` is a separate overlay, not a lifecycle stage — a pickup can be
// flagged Reattempt/Cancelled at any point before completion
// without blocking the rest of the flow, same way a real ground issue
// wouldn't stop a partner from still trying the rest of their run.
import { getSession } from './session.js'
import { PARTNER_USERS } from './directory.js'
import { nextAwbFamily, buildAwb, buildStockPackId, scanStockSerial, DOCKET_SUFFIX } from './awb.js'

export const PICKUP_STATUS = {
  PENDING: 'pending',
  DETAILS_PENDING: 'details_pending',
  LABEL_PENDING: 'label_pending',
  SCANNING: 'scanning',
  PICKED_UP: 'picked_up',
  REACHED_MINI_HUB: 'reached_mini_hub',
}

export const PICKUP_STATUS_LABEL = {
  [PICKUP_STATUS.PENDING]: 'Pending',
  [PICKUP_STATUS.DETAILS_PENDING]: 'Docket Pending',
  [PICKUP_STATUS.LABEL_PENDING]: 'Labels Pending',
  [PICKUP_STATUS.SCANNING]: 'Scanning',
  [PICKUP_STATUS.PICKED_UP]: 'Picked Up',
  [PICKUP_STATUS.REACHED_MINI_HUB]: 'Reached Mini Hub',
}

export const PICKUP_STATUS_BADGE = {
  [PICKUP_STATUS.PENDING]: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
  [PICKUP_STATUS.DETAILS_PENDING]: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  [PICKUP_STATUS.LABEL_PENDING]: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  [PICKUP_STATUS.SCANNING]: 'bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200',
  [PICKUP_STATUS.PICKED_UP]: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  [PICKUP_STATUS.REACHED_MINI_HUB]: 'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200',
}

// A pickup that cannot happen right now ends in one of two ways, like courier apps:
//   REATTEMPT = it can still happen, Ops reschedules it 
//   CANCELLED = the driver asked to cancel it; the web console does the actual cancelling
//   MISSED    = set automatically when the slot ends 2h ago with no action (the driver never picks it)
export const EXCEPTION_TYPE = {
  REATTEMPT: 'reattempt',
  CANCELLED: 'cancelled',
  MISSED: 'missed',
}

export const EXCEPTION_LABEL = {
  [EXCEPTION_TYPE.REATTEMPT]: 'Reattempt',
  [EXCEPTION_TYPE.CANCELLED]: 'Cancel requested',
  [EXCEPTION_TYPE.MISSED]: 'Missed',
}

export const EXCEPTION_BADGE = {
  [EXCEPTION_TYPE.REATTEMPT]: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
  [EXCEPTION_TYPE.CANCELLED]: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
  [EXCEPTION_TYPE.MISSED]: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
}

// Reasons for a pickup that could not happen. The driver picks the reason first, then the outcome: each
// reason suggests one (suggest) but the driver can choose the other. What the driver sees depends on
// where they are: at the pickup place or still on the way (reasonsFor). Lists run most common first,
// least common last (my estimate, not carrier data). Flags: call = must have called the contact;
// photo = photo of the place (only once at the place); note = written note required.
// "Customer cancelled", "Cannot carry" follow the Leap Frog sheet (Pickup Registration); the rest follow
// reason buckets used by Indian courier platforms (Shiprocket, ClickPost). Demo values: confirm the list.
const R = EXCEPTION_TYPE.REATTEMPT
const C = EXCEPTION_TYPE.CANCELLED
const REASONS = {
  not_ready: { emoji: '📦', label: 'Parcels or documents not ready', suggest: R, call: true, photo: true },
  poc_unavailable: { emoji: '📵', label: 'Consignor POC not available', suggest: R, call: true, photo: true, note: true, notePlaceholder: 'What happened? e.g. place closed, phone not answering (required)' },
  address_wrong: { emoji: '📍', label: 'Cannot find the pickup address', suggest: R, call: true },
  come_later: { emoji: '⏰', label: 'Consignor asked to come later', suggest: R },
  vehicle_issue: { emoji: '🚚', label: 'Vehicle problem on our side', suggest: R },
  customer_cancelled: { emoji: '🙅', label: 'Customer asked to cancel the pickup', suggest: C, call: true },
  cannot_carry: { emoji: '🚫', label: 'Cannot carry: very big, fragile, etc.', suggest: C },
  other: { emoji: '💬', label: 'Other reason', suggest: null, note: true },
}
const ORDER = {
  site: ['not_ready', 'poc_unavailable', 'come_later', 'vehicle_issue', 'customer_cancelled', 'cannot_carry', 'other'],
  way: ['vehicle_issue', 'address_wrong', 'poc_unavailable', 'not_ready', 'come_later', 'customer_cancelled', 'cannot_carry', 'other'],
}
export const reasonsFor = (atSite) => ORDER[atSite ? 'site' : 'way'].map((id) => ({ id, ...REASONS[id] }))
export const reasonById = (id) => (REASONS[id] ? { id, ...REASONS[id] } : null)
// Come-back days offered for a Reattempt: the next 3 days, always shown as plain dates (Yugal: no "Tomorrow" wording).
export function reattemptDays() {
  const fmt = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
  return [1, 2, 3].map((n) => {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return { label: fmt(d), value: fmt(d) }
  })
}

// Any exception closes the stop: the driver moves on to the next one.
export const isClosedOut = (p) => !!p.exception

// mapX/mapY are percentage positions on the Route tab's schematic map
// (0–100), hand-placed to read as a plausible route, not real geocoding.
//
// infoCompleteness drives which case of the label-printing flowchart a
// pickup's Print Labels step follows: 'full' = everything was known before
// pickup (Case 1 — docket/labels effectively pre-generated), 'minimal' =
// only the consignor/FROM side was known at booking (Case 2 — partner
// decides printer vs stock stickers on-site). Mixed across the seed so both
// cases have a live example to demo.
let pickups = [
  {
    id: 'PU-10231',
    // Demo: 5 consignees booked; two dockets were already raised from the Web console before the driver arrived.
    bookedConsignees: ['Titan Eye Plus, Delhi', 'Lenskart Store, Noida', 'Vision Express, Gurugram', 'Specsmakers, Faridabad', 'Eyewear Hub, Ghaziabad'],
    dockets: [
      { consignee: { name: 'Titan Eye Plus, Delhi' }, actualWeightKg: 24, volumetricWeightKg: 26, packagesCount: 2, docketNumber: '4820017345', ewayBillNo: '123456789005', createdVia: { source: 'web', name: 'Neha Sharma', phone: '98765 43210' } },
      undefined,
      { consignee: { name: 'Vision Express, Gurugram' }, actualWeightKg: 18, volumetricWeightKg: 18, packagesCount: 1, docketNumber: '4820017346', ewayBillNo: '123456789006', createdVia: { source: 'web', name: 'Amit Verma', phone: '99887 76655' } },
    ],
    prsId: 'PRS-101',
    sequence: 1,
    client: 'Lenskart Solutions Pvt Ltd',
    consignor: { name: 'Ramesh Kumar', phone: '98110 22334' },
    address: 'Plot 14, Sector 18, Udyog Vihar, Gurugram, Haryana',
    pincode: '122015',
    city: 'Gurugram',
    slot: '10:00 AM – 12:00 PM',
    estWeightKg: 120,
    packagesEstimate: 8,
    mapX: 22, mapY: 14,
    infoCompleteness: 'full',
    status: PICKUP_STATUS.PENDING,
    exception: null,
    consignee: null,
    actualWeightKg: 42,
    volumetricWeightKg: 44,
    packagesCount: 3,
    awbFamily: nextAwbFamily(),
    docketNumber: null,
    scannedCount: 0,
    packs: [],
  },
  {
    id: 'PU-10232',
    bookedConsignees: ['Myntra Warehouse', 'Ajio Store'],
    // Demo: two dockets were already raised from the Web console before the driver arrived.
    dockets: [
      { consignee: { name: 'Myntra Warehouse, Bengaluru' }, actualWeightKg: 120, volumetricWeightKg: 134, packagesCount: 6, docketNumber: '4820017351', ewayBillNo: '123456789007', createdVia: { source: 'web', name: 'Neha Sharma', phone: '98765 43210' } },
      { consignee: { name: 'Ajio Store, Mumbai' }, actualWeightKg: 96, volumetricWeightKg: 90, packagesCount: 5, docketNumber: '4820017352', ewayBillNo: '123456789008', createdVia: { source: 'web', name: 'Amit Verma', phone: '99887 76655' } },
    ],
    prsId: 'PRS-101',
    sequence: 2,
    client: 'Nykaa Fashion',
    consignor: { name: 'Priya Sharma', phone: '98730 44521' },
    address: 'Tower B, DLF Cyber City, Gurugram, Haryana',
    pincode: '122002',
    city: 'Gurugram',
    slot: '11:00 AM – 1:00 PM',
    estWeightKg: 340,
    packagesEstimate: 15,
    mapX: 68, mapY: 28,
    infoCompleteness: 'minimal',
    status: PICKUP_STATUS.PENDING,
    exception: null,
    consignee: null,
    actualWeightKg: null,
    volumetricWeightKg: null,
    packagesCount: null,
    awbFamily: null,
    docketNumber: null,
    scannedCount: 0,
    packs: [],
  },
  {
    id: 'PU-10233',
    bookedConsignees: ['Croma Retail', 'Reliance Digital', 'Vijay Sales'],
    prsId: 'PRS-101',
    sequence: 3,
    client: 'BlueDart Warehouse',
    consignor: { name: 'Vikram Singh', phone: '99998 12345' },
    address: 'Sector 32, Udyog Vihar Phase IV, Gurugram, Haryana',
    pincode: '122001',
    city: 'Gurugram',
    slot: '12:30 PM – 2:00 PM',
    estWeightKg: 60,
    packagesEstimate: 3,
    mapX: 46, mapY: 52,
    infoCompleteness: 'full',
    status: PICKUP_STATUS.PENDING,
    exception: { type: EXCEPTION_TYPE.MISSED, reasonLabel: 'Not visited within 2 hours of the slot', auto: true, at: 'Today, 2:30 PM' },
    consignee: null,
    actualWeightKg: null,
    volumetricWeightKg: null,
    packagesCount: null,
    awbFamily: null,
    docketNumber: null,
    scannedCount: 0,
    packs: [],
  },
  {
    id: 'PU-10234',
    prsId: 'PRS-101',
    sequence: 4,
    client: 'Purplle Beauty Pvt Ltd',
    consignor: { name: 'Anjali Gupta', phone: '98110 55678' },
    address: 'Plot 9, IMT Manesar, Gurugram, Haryana',
    pincode: '122051',
    city: 'Gurugram',
    slot: '1:30 PM – 3:00 PM',
    estWeightKg: 210,
    packagesEstimate: 10,
    mapX: 74, mapY: 78,
    infoCompleteness: 'minimal',
    status: PICKUP_STATUS.PENDING,
    exception: null,
    consignee: null,
    actualWeightKg: null,
    volumetricWeightKg: null,
    packagesCount: null,
    awbFamily: null,
    docketNumber: null,
    scannedCount: 0,
    packs: [],
  },
  {
    id: 'PU-10235',
    prsId: 'PRS-101',
    sequence: 5,
    client: 'Zepto Dark Store',
    consignor: { name: 'Suresh Yadav', phone: '98110 99887' },
    address: 'Sector 14, Gurugram, Haryana',
    pincode: '122001',
    city: 'Gurugram',
    slot: '3:00 PM – 4:30 PM',
    estWeightKg: 45,
    packagesEstimate: 4,
    mapX: 26, mapY: 108,
    infoCompleteness: 'full',
    status: PICKUP_STATUS.PENDING,
    exception: null,
    consignee: null,
    actualWeightKg: null,
    volumetricWeightKg: null,
    packagesCount: null,
    awbFamily: null,
    docketNumber: null,
    scannedCount: 0,
    packs: [],
  },
  {
    id: 'PU-10236',
    prsId: 'PRS-102',
    sequence: 1,
    client: 'Myntra Designs Pvt Ltd',
    consignor: { name: 'Rohit Malhotra', phone: '98101 11223' },
    address: 'Plot 22, Sector 8, IMT Manesar, Gurugram, Haryana',
    pincode: '122051',
    city: 'Gurugram',
    slot: '9:30 AM – 11:00 AM',
    estWeightKg: 180,
    packagesEstimate: 9,
    mapX: 30, mapY: 18,
    infoCompleteness: 'full',
    status: PICKUP_STATUS.PENDING,
    exception: null,
    consignee: null,
    actualWeightKg: null,
    volumetricWeightKg: null,
    packagesCount: null,
    awbFamily: null,
    docketNumber: null,
    scannedCount: 0,
    packs: [],
  },
  {
    id: 'PU-10237',
    prsId: 'PRS-102',
    sequence: 2,
    client: 'Meesho Fulfilment',
    consignor: { name: 'Neha Kapoor', phone: '98101 33445' },
    address: 'Unit 5, Binola Industrial Area, Gurugram, Haryana',
    pincode: '122413',
    city: 'Gurugram',
    slot: '11:30 AM – 1:00 PM',
    estWeightKg: 95,
    packagesEstimate: 5,
    mapX: 60, mapY: 50,
    infoCompleteness: 'minimal',
    status: PICKUP_STATUS.PENDING,
    exception: null,
    consignee: null,
    actualWeightKg: null,
    volumetricWeightKg: null,
    packagesCount: null,
    awbFamily: null,
    docketNumber: null,
    scannedCount: 0,
    packs: [],
  },
  {
    id: 'PU-10238',
    prsId: 'PRS-102',
    sequence: 3,
    client: 'FirstCry Warehouse',
    consignor: { name: 'Deepak Rawat', phone: '98101 55667' },
    address: 'Plot 3, Sector 5, IMT Manesar, Gurugram, Haryana',
    pincode: '122050',
    city: 'Gurugram',
    slot: '2:00 PM – 3:30 PM',
    estWeightKg: 140,
    packagesEstimate: 7,
    mapX: 40, mapY: 85,
    infoCompleteness: 'full',
    status: PICKUP_STATUS.PENDING,
    exception: null,
    consignee: null,
    actualWeightKg: null,
    volumetricWeightKg: null,
    packagesCount: null,
    awbFamily: null,
    docketNumber: null,
    scannedCount: 0,
    packs: [],
  },
  {
    id: 'PU-10239',
    prsId: 'PRS-103',
    sequence: 1,
    client: 'Pepperfry Hub',
    consignor: { name: 'Arun Bhatia', phone: '98102 77889' },
    address: 'Plot 41, Sector 37, Gurugram, Haryana',
    pincode: '122001',
    city: 'Gurugram',
    slot: '12:00 PM – 1:30 PM',
    estWeightKg: 70,
    packagesEstimate: 4,
    mapX: 35, mapY: 22,
    infoCompleteness: 'minimal',
    status: PICKUP_STATUS.PENDING,
    exception: null,
    consignee: null,
    actualWeightKg: null,
    volumetricWeightKg: null,
    packagesCount: null,
    awbFamily: null,
    docketNumber: null,
    scannedCount: 0,
    packs: [],
  },
  {
    id: 'PU-10240',
    prsId: 'PRS-103',
    sequence: 2,
    client: 'Decathlon Store',
    consignor: { name: 'Kavita Rao', phone: '98102 99001' },
    address: 'Sector 29, Leisure Valley Road, Gurugram, Haryana',
    pincode: '122002',
    city: 'Gurugram',
    slot: '2:30 PM – 4:00 PM',
    estWeightKg: 110,
    packagesEstimate: 6,
    mapX: 65, mapY: 70,
    infoCompleteness: 'full',
    status: PICKUP_STATUS.PENDING,
    exception: null,
    consignee: null,
    actualWeightKg: null,
    volumetricWeightKg: null,
    packagesCount: null,
    awbFamily: null,
    docketNumber: null,
    scannedCount: 0,
    packs: [],
  },
]

// Run sheets belong to a partner organisation and are assigned to one of its
// Driver accounts (driverId null = not assigned yet — the Primary Account
// picks the driver). A driver works only the run sheet assigned to them.
// Run sheets are auto-assigned by the LT system (from the shipping console)
// to the partner and to a driver within it — nobody on the partner side
// creates assignments. The Primary Account can only manage them afterwards
// (switch/swap drivers, set drivers on/off duty). `log` is the audit trail.
const prsList = [
  { id: 'PRS-101', partnerId: 'speedex', hubName: 'Gurugram Udyog Vihar Hub', generatedAt: 'Today, 8:40 AM', driverId: 'drv-ravi', log: [{ text: 'Auto-assigned to Ravi Kumar', by: 'LT System', at: '8:40 AM' }] },
  { id: 'PRS-102', partnerId: 'speedex', hubName: 'Manesar IMT Hub', generatedAt: 'Today, 8:55 AM', driverId: 'drv-mohan', log: [{ text: 'Auto-assigned to Mohan Lal', by: 'LT System', at: '8:55 AM' }] },
  { id: 'PRS-103', partnerId: 'speedex', hubName: 'Gurugram Sector 37 Hub', generatedAt: 'Today, 9:10 AM', driverId: 'drv-imran', log: [{ text: 'Auto-assigned to Imran Khan', by: 'LT System', at: '9:10 AM' }] },
]

// Drivers a Primary Account has switched off duty (leave, vehicle in
// service…). The auto-assigner and the manual picker both skip them.
const offDuty = new Set()
export function isOnDuty(driverId) {
  return !offDuty.has(driverId)
}

// Session-local — drives the one-time "New Run Sheet Assigned" banner on
// Home. No backend/push exists in this prototype, so an in-app banner is as
// close as it gets to "the assigned Partner should be notified".
let prsNotificationSeen = false
export function isPrsNotificationSeen() {
  return prsNotificationSeen
}
export function markPrsNotificationSeen() {
  prsNotificationSeen = true
}

// The signed-in driver's own run sheet (undefined if none assigned).
export const getEveryPickup = () => pickups
export const getPrs = (id) => prsList.find((r) => r.id === id)
export function getActivePrs() {
  const driverId = getSession()?.driverId
  return driverId ? prsList.find((r) => r.driverId === driverId) : undefined
}

export function getPickups() {
  const prs = getActivePrs()
  if (!prs) return []
  return pickups.filter((p) => p.prsId === prs.id).sort((a, b) => a.sequence - b.sequence)
}

// ---- Primary Account (oversight) helpers ----
export function isPickupDone(p) {
  return p.status === PICKUP_STATUS.PICKED_UP || p.status === PICKUP_STATUS.REACHED_MINI_HUB
}

export function getPrsPickups(prsId) {
  return pickups.filter((p) => p.prsId === prsId).sort((a, b) => a.sequence - b.sequence)
}

export const PRS_STATE = { UNASSIGNED: 'unassigned', NOT_STARTED: 'not_started', IN_PROGRESS: 'in_progress', COMPLETED: 'completed' }
export const PRS_STATE_LABEL = {
  unassigned: 'Unassigned',
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
}
export const PRS_STATE_BADGE = {
  unassigned: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
  not_started: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
  in_progress: 'bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-200',
  completed: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
}

export function getPrsSummary(prs) {
  const list = getPrsPickups(prs.id)
  const done = list.filter(isPickupDone).length
  const started = list.some((p) => p.status !== PICKUP_STATUS.PENDING)
  let state = PRS_STATE.NOT_STARTED
  if (!prs.driverId) state = PRS_STATE.UNASSIGNED
  else if (list.length && done === list.length) state = PRS_STATE.COMPLETED
  else if (started) state = PRS_STATE.IN_PROGRESS
  return {
    ...prs,
    pickups: list,
    total: list.length,
    done,
    exceptions: list.filter((p) => p.exception).length,
    weightKg: list.reduce((sum, p) => sum + p.estWeightKg, 0),
    state,
    pct: list.length ? Math.round((done / list.length) * 100) : 0,
  }
}

function getPartnerDriverName(driverId) {
  return PARTNER_USERS.find((u) => u.driverId === driverId)?.name || 'driver'
}

export function getPartnerPrsList(partnerId) {
  return prsList.filter((r) => r.partnerId === partnerId).map(getPrsSummary)
}

export function getPrsById(prsId) {
  const prs = prsList.find((r) => r.id === prsId)
  return prs ? getPrsSummary(prs) : undefined
}

export function getDriverPrs(driverId) {
  const prs = prsList.find((r) => r.driverId === driverId)
  return prs ? getPrsSummary(prs) : undefined
}

// A driver can be switched any time before the run is completed. A driver
// already on another run sheet can only be swapped with if that run hasn't
// started; mid-run drivers are locked.
export function canReassign(prsId) {
  const s = getPrsById(prsId)
  return !!s && s.state !== PRS_STATE.COMPLETED
}

// Why a given driver can't take this run sheet right now (null = allowed).
export function driverBlockReason(prsId, driverId) {
  const own = prsList.find((r) => r.id === prsId)
  if (own?.driverId === driverId) return null
  if (!isOnDuty(driverId)) return 'Off duty'
  const other = prsList.find((r) => r.driverId === driverId && r.id !== prsId)
  if (other) {
    const st = getPrsSummary(other).state
    if (st === PRS_STATE.IN_PROGRESS) return `Mid-run on ${other.id}`
    if (st === PRS_STATE.COMPLETED) return `Finished ${other.id}`
  }
  return null
}

export function assignPrs(prsId, driverId, { reason, by } = {}) {
  const prs = prsList.find((r) => r.id === prsId)
  if (!prs || !canReassign(prsId) || !driverId) return null
  if (driverBlockReason(prsId, driverId)) return null
  const stamp = 'Just now'
  const other = prsList.find((r) => r.driverId === driverId && r.id !== prsId)
  const prevId = prs.driverId
  const nameOf = (id) => getPartnerDriverName(id)
  if (other) {
    other.driverId = prevId
    other.log.push({ text: `Switched to ${prevId ? nameOf(prevId) : 'no driver'} (swap with ${prsId})`, by: by || 'Primary Account', at: stamp, reason })
  }
  prs.driverId = driverId
  prs.log.push({ text: `${prevId ? `Switched from ${nameOf(prevId)} to` : 'Assigned to'} ${nameOf(driverId)}${other ? ` (swap with ${other.id})` : ''}`, by: by || 'Primary Account', at: stamp, reason })
  prsNotificationSeen = false
  return prs
}

export function setDutyStatus(driverId, onDuty) {
  if (onDuty) offDuty.delete(driverId)
  else offDuty.add(driverId)
}

// Every flagged pickup across a partner's run sheets, with its run sheet.
export function getPartnerExceptions(partnerId) {
  return prsList
    .filter((r) => r.partnerId === partnerId)
    .flatMap((r) => getPrsPickups(r.id).filter((p) => p.exception).map((p) => ({ pickup: p, prs: getPrsSummary(r) })))
}


export function getPickup(id) {
  return pickups.find((p) => p.id === id)
}

export function startPickup(id) {
  const p = getPickup(id)
  if (p && p.status === PICKUP_STATUS.PENDING) p.status = PICKUP_STATUS.DETAILS_PENDING
  return p
}

// Everything that was optional back at booking (Create Pickup) — consignee,
// actual/volumetric weight, final package count — becomes mandatory here,
// on-site, before a docket can be raised. This IS the "Create Docket" step:
// Docket Status reads Pending right up until this submits, at which point
// the docket number is generated immediately (the family/AWB series is
// reserved here too, since packagesCount first becomes known here) and the
// pickup moves on to Print Labels — not straight to scanning, since no pack
// IDs exist yet.
// ---- Dockets at one pickup -----------------------------------------------------------------
// One pickup can carry several dockets (one per consignee). The minimum comes from the consignees
// booked on the pickup; the driver can add more on site. `docketCount` is what the driver confirmed,
// `dockets[i]` holds docket i once created. `createdVia` = { source: 'phone' | 'web', name } — a docket
// raised from the Web console beforehand arrives with source 'web' and the creator's name.
export const minDockets = (p) => Math.max(1, p?.bookedConsignees?.length || 1)
export const docketCount = (p) => Math.max(minDockets(p), p?.docketCount || 0)
export function setDocketCount(id, n) {
  const p = getPickup(id)
  if (p) p.docketCount = Math.max(minDockets(p), Math.min(20, n))
  return p
}
export const docketSlots = (p) => Array.from({ length: docketCount(p) }, (_, i) => ({ index: i, booked: p.bookedConsignees?.[i] || null, done: p.dockets?.[i] || null, failed: !!p.failedDockets?.[i] }))
// Every docket is either created or marked failed.
export const allDocketsCreated = (p) => docketSlots(p).every((sl) => sl.done || sl.failed)
// "All dockets done" with consignees still unraised: the driver moves on to labelling with what exists.
export function finishDockets(id) {
  const p = getPickup(id)
  if (p && (p.dockets || []).some(Boolean)) p.status = PICKUP_STATUS.LABEL_PENDING
  return p
}
// A docket that could not be raised (consignee refused, goods not ready…). Reversible until the pickup moves on.
export function setDocketFailed(id, i, failed) {
  const p = getPickup(id)
  if (!p) return null
  p.failedDockets = p.failedDockets || []
  p.failedDockets[i] = failed
  if (failed && allDocketsCreated(p) && (p.dockets || []).some(Boolean)) p.status = PICKUP_STATUS.LABEL_PENDING
  return p
}

export function saveFieldDetails(id, { consignee, actualWeightKg, volumetricWeightKg, packagesCount, docketNumber, docket }, slot = null) {
  const p = getPickup(id)
  if (!p) return null
  if (slot !== null) {
    p.dockets = p.dockets || []
    p.dockets[slot] = { consignee, actualWeightKg: Number(actualWeightKg) || 0, volumetricWeightKg: Number(volumetricWeightKg) || 0, packagesCount: Number(packagesCount) || 0, docketNumber, docket, createdVia: { source: 'phone', name: 'You' } }
    const made = p.dockets.filter(Boolean)
    p.consignee = consignee
    p.actualWeightKg = made.reduce((n, d) => n + d.actualWeightKg, 0)
    p.volumetricWeightKg = made.reduce((n, d) => n + d.volumetricWeightKg, 0)
    p.packagesCount = made.reduce((n, d) => n + d.packagesCount, 0)
    p.awbFamily = p.awbFamily ?? nextAwbFamily()
    p.docketNumber = docketNumber ?? buildAwb(p.awbFamily, DOCKET_SUFFIX)
    p.docket = docket ?? null
    if (allDocketsCreated(p)) p.status = PICKUP_STATUS.LABEL_PENDING
    return p
  }
  p.consignee = consignee
  p.actualWeightKg = Number(actualWeightKg) || 0
  p.volumetricWeightKg = Number(volumetricWeightKg) || 0
  p.packagesCount = Number(packagesCount) || 0
  p.awbFamily = p.awbFamily ?? nextAwbFamily()
  // Create Docket supplies the mode-based 10-digit docket number and the full docket; fall back to the old AWB-style number.
  p.docketNumber = docketNumber ?? buildAwb(p.awbFamily, DOCKET_SUFFIX)
  p.docket = docket ?? null
  p.status = PICKUP_STATUS.LABEL_PENDING
  return p
}

// Called once Print Labels resolves which case applied (system print /
// stock stickers / offline fallback) into a concrete list of packs. `packs`
// is `[{ packId, source: 'system'|'stock', linked }]` — one entry per
// physical package, "1 pack = 1 ID forever" per the label-printing
// flowchart. packagesCount is re-derived from packs.length so a Case-1
// "printed MORE than needed" reconciliation (excess labels voided) is
// reflected as the real, smaller system count.
export function preparePacks(id, packs, slot = null) {
  const p = getPickup(id)
  if (!p) return null
  if (slot === null) {
    p.packs = packs
  } else {
    // One docket at a time: its packs join the ones already labelled for the other dockets.
    p.packs = [...(p.packs || []).filter((x) => x.docket !== slot), ...packs.map((x) => ({ ...x, docket: slot }))]
    p.scanSlot = slot
  }
  p.packagesCount = p.packs.length
  p.status = PICKUP_STATUS.SCANNING
  return p
}

// Where each raised docket stands in labelling: not labelled yet, labelled (scan pending) or fully scanned.
export function labelRows(p) {
  return (p.dockets || []).map((d, index) => d && { index, d, packs: (p.packs || []).filter((x) => x.docket === index) }).filter(Boolean)
    .map((r) => ({ ...r, state: r.packs.length === 0 ? 'todo' : r.packs.every((x) => x.scanned) ? 'done' : 'scanning' }))
}
// Where "Start Labelling" goes: straight to the docket when there is only one, else ask which docket.
export function labelRoute(p) {
  const rows = labelRows(p)
  return rows.length === 1 ? `/pickup/${p.id}/print-labels?docket=${rows[0].index}` : `/pickup/${p.id}/labelling`
}

// Builds a fresh all-system packs list for the common case (no stock
// stickers, nothing to reconcile) — used by Print Labels' simpler paths.
export function buildSystemPacks(awbFamily, count, { linked = true } = {}) {
  return Array.from({ length: count }, (_, i) => ({
    packId: buildAwb(awbFamily, String(i + 1).padStart(2, '0')),
    source: 'system',
    linked,
  }))
}

export function buildStockPacks(rangeStart, count, { linked = true } = {}) {
  return Array.from({ length: count }, (_, i) => ({
    packId: rangeStart == null ? null : buildStockPackId(rangeStart, i), // null = serial is read when the sticker is scanned
    source: 'stock',
    linked,
  }))
}

// One tap = one sticker scanned — "paste the label, then scan" — pulling
// the next not-yet-scanned entry off the pack list Print Labels already
// built (no ID is invented here). The docket already exists (raised back at
// Create Docket), so the last scan just flips the pickup to Picked Up.
export function scanNextPackage(id) {
  const p = getPickup(id)
  if (!p) return p
  const next = p.packs.find((pack) => !pack.scanned)
  if (!next) return p
  if (!next.packId) next.packId = scanStockSerial()
  next.scanned = true
  p.scannedCount += 1
  const rows = labelRows(p)
  const tagged = p.packs.some((x) => x.docket !== undefined)
  if (p.scannedCount === p.packagesCount && (!tagged || rows.every((r) => r.state === 'done'))) {
    p.status = PICKUP_STATUS.PICKED_UP
  } else if (tagged && p.scannedCount === p.packagesCount) {
    p.status = PICKUP_STATUS.LABEL_PENDING // this docket is done; the others still need labels
  }
  return p
}

// ---- Mini Hub drops ----
// A driver does NOT have to finish the whole PRS before dropping. Any pickup that is PICKED_UP and still in
// the vehicle ("carrying") can go on a drop trip, even if other pickups on the PRS are still to do. A drop is:
//   on_way  -> driver chose the pickups and is travelling to the hub (can still cancel the trip)
//   arrived -> driver tapped "Arrived at Mini hub". The driver's work is complete: the pickups become
//              REACHED_MINI_HUB and an unload request goes to the LT team (hub app). Driver waits for unloading.
//   done    -> the hub team unloaded and scanned the parcels (hub app, not built yet; unloadDrop() is its hook)
// A PRS can have many drops (a second trip for the pickups finished later). The scan, weight check and
// Missing / Damaged flags are done by the hub team, not the driver.
export const DROP_STAGE = { ON_WAY: 'on_way', ARRIVED: 'arrived', DONE: 'done' }
const drops = []

export const isCarrying = (p) => p.status === PICKUP_STATUS.PICKED_UP && !p.dropId
// Picked up, still in the vehicle, not yet on a drop trip.
export function getCarrying() {
  return getPickups().filter(isCarrying)
}
export function isReadyForMiniHub() {
  return getCarrying().length > 0
}

// The drop to act on: the trip on its way if there is one, otherwise the latest one waiting to be unloaded.
export function getOpenDrop() {
  const prs = getActivePrs()
  if (!prs) return undefined
  const mine = drops.filter((d) => d.prsId === prs.id && d.stage !== DROP_STAGE.DONE)
  return mine.find((d) => d.stage === DROP_STAGE.ON_WAY) || mine[mine.length - 1]
}
export function getDrops() {
  const prs = getActivePrs()
  return prs ? drops.filter((d) => d.prsId === prs.id) : []
}
// The drop trip that is still on the way to the hub (the driver cannot start another one meanwhile).
export function getTripDrop() {
  const d = getOpenDrop()
  return d && d.stage === DROP_STAGE.ON_WAY ? d : undefined
}
export const getDrop = (id) => drops.find((d) => d.id === id)
export const dropPickups = (d) => (d ? pickups.filter((p) => d.pickupIds.includes(p.id)).sort((a, b) => a.sequence - b.sequence) : [])
export const isOnDropTrip = (p) => { const d = p.dropId && getDrop(p.dropId); return !!d && d.stage !== DROP_STAGE.DONE }

// The parcels of a pickup that go through the hub scan. A pickup raised from the web console can reach
// Picked Up without packs, so make them from the package count (demo ids) once it joins a drop.
export function dropPacks(p) {
  return p.packs || []
}
function ensurePacks(p) {
  if (p.packs && p.packs.length) return
  const n = Math.max(1, p.packagesCount || (p.dockets || []).filter(Boolean).reduce((s, d) => s + (d.packagesCount || 0), 0) || 1)
  const base = p.docketNumber || p.dockets?.find(Boolean)?.docketNumber || p.id.replace('PU-', '')
  p.packs = Array.from({ length: n }, (_, i) => ({ packId: `${base}${String(i + 1).padStart(3, '0')}`, scanned: true, source: 'system' }))
}

export function startDrop(pickupIds) {
  const prs = getActivePrs()
  if (!prs || getTripDrop()) return getTripDrop()
  const chosen = getCarrying().filter((p) => pickupIds.includes(p.id))
  if (!chosen.length) return undefined
  const n = drops.filter((d) => d.prsId === prs.id).length + 1
  const d = { id: `DRP-${prs.id.replace('PRS-', '')}-${n}`, prsId: prs.id, hubName: prs.hubName, pickupIds: chosen.map((p) => p.id), stage: DROP_STAGE.ON_WAY, startedAt: Date.now() }
  chosen.forEach((p) => { ensurePacks(p); p.dropId = d.id })
  drops.push(d)
  return d
}

// Changed their mind before reaching the hub: the pickups go back to "in the vehicle".
export function cancelDrop(id) {
  const d = getDrop(id)
  if (!d || d.stage !== DROP_STAGE.ON_WAY) return
  dropPickups(d).forEach((p) => { p.dropId = null })
  drops.splice(drops.indexOf(d), 1)
}

// "Arrived at Mini hub" is the driver's last step: the pickups count as reached, and an unload request
// goes to the LT team. Unloading and scanning are then done by the hub team.
export function arriveAtHub(id) {
  const d = getDrop(id)
  if (d && d.stage === DROP_STAGE.ON_WAY) {
    d.stage = DROP_STAGE.ARRIVED
    d.arrivedAt = Date.now()
    d.unloadRequestId = `UNL-${d.id.replace('DRP-', '')}`
    dropPickups(d).forEach((p) => { if (p.status === PICKUP_STATUS.PICKED_UP) { p.status = PICKUP_STATUS.REACHED_MINI_HUB; p.droppedAt = d.arrivedAt } })
  }
  return d
}

// ---- Hub side (LT Team app, Shift Executive) ----
// The hub team unloads the vehicle: every parcel is scanned in, or flagged Missing / Damaged, then the unload
// is completed. Demo values: weight check and gate pass are not modelled.
const packDone = (x) => !!(x.hubScanned || x.hubIssue)
export function getAllDrops() {
  return drops
}
export function unloadProgress(d) {
  const packs = dropPickups(d).flatMap(dropPacks)
  const done = packs.filter(packDone).length
  const issues = packs.filter((x) => x.hubIssue).length
  return { total: packs.length, done, scanned: packs.filter((x) => x.hubScanned).length, issues, left: packs.length - done }
}
// One scan = the next parcel not yet scanned, in pickup order.
export function scanNextAtHub(id) {
  const d = getDrop(id)
  if (!d || d.stage !== DROP_STAGE.ARRIVED) return undefined
  for (const p of dropPickups(d)) {
    const x = dropPacks(p).find((k) => !packDone(k))
    if (x) { x.hubScanned = true; return x }
  }
  return undefined
}
export function flagHubPack(id, packId, kind) {
  const d = getDrop(id)
  if (!d || d.stage !== DROP_STAGE.ARRIVED) return
  for (const p of dropPickups(d)) {
    const x = dropPacks(p).find((k) => k.packId === packId)
    if (x && !x.hubScanned) x.hubIssue = kind
  }
}
export function unflagHubPack(id, packId) {
  const d = getDrop(id)
  if (!d || d.stage !== DROP_STAGE.ARRIVED) return
  for (const p of dropPickups(d)) {
    const x = dropPacks(p).find((k) => k.packId === packId)
    if (x && x.hubIssue) x.hubIssue = null
  }
}
export function unloadDrop(id, by = 'Hub team') {
  const d = getDrop(id)
  if (!d || d.stage !== DROP_STAGE.ARRIVED || unloadProgress(d).left > 0) return undefined
  d.stage = DROP_STAGE.DONE
  d.completedAt = Date.now()
  d.unloadedBy = by
  topUpWaiting() // demo: the next vehicle arrives so 5 keep waiting
  return d
}
// Totals for a drop. Demo values: weight comes from the dockets.
export function dropTotals(d) {
  const ps = dropPickups(d)
  const kg = Math.round(ps.reduce((n, p) => n + ((p.dockets || []).filter(Boolean).reduce((m, k) => m + (k.actualWeightKg || 0), 0) || p.actualWeightKg || 0), 0))
  return { pickups: ps.length, parcels: ps.flatMap(dropPacks).length, kg }
}
// Site POC at each hub. Demo values.
const HUB_POC = {
  'Gurugram Udyog Vihar Hub': { name: 'Sandeep Rawat', role: 'Hub Executive', phone: '9811100401' },
  'Manesar IMT Hub': { name: 'Vikram Chauhan', role: 'Hub Executive', phone: '9811100402' },
  'Gurugram Sector 37 Hub': { name: 'Deepak Malik', role: 'Hub Executive', phone: '9811100403' },
}
export const hubPoc = (hubName) => HUB_POC[hubName] || { name: 'Hub desk', role: 'LT Hub Team', phone: '9811100400' }

// Demo values: other vehicles at the Udyog Vihar hub so the hub team's screens are not empty on first login.
// One has arrived and waits to be unloaded, one is still on the way, one was unloaded earlier (parcels stored).
// Dockets are 10 digits, parcels are 12 digits (docket + 2 digits).
const DEMO_CONSIGNEES = ['Reliance Trends, Mumbai', 'Pantaloons, Pune', 'Westside, Bengaluru', 'Max Fashion, Hyderabad', 'Lifestyle, Chennai', 'Shoppers Stop, Kolkata']
function seedHubDemo() {
  const hub = 'Gurugram Udyog Vihar Hub'
  let n = 0
  ;[['PRS-103', DROP_STAGE.ARRIVED, 22, 0, 2], ['PRS-102', DROP_STAGE.ON_WAY, 0, 0, 2], ['PRS-102', DROP_STAGE.DONE, 95, 2, 3]].forEach(([prsId, stage, minsAgo, from, to], k) => {
    const list = pickups.filter((p) => p.prsId === prsId).slice(from, to)
    if (!list.length) return
    const d = { id: `DRP-${prsId.replace('PRS-', '')}-${k === 2 ? 2 : 1}`, prsId, hubName: hub, pickupIds: list.map((p) => p.id), stage, startedAt: Date.now() - (minsAgo + 25 + k * 10) * 60000 }
    list.forEach((p) => {
      n += 1
      const docket = `48200${String(18300 + n * 7)}`
      p.docketNumber = p.docketNumber || docket
      p.consignee = p.consignee || { name: DEMO_CONSIGNEES[n % DEMO_CONSIGNEES.length] }
      p.packagesCount = 2
      p.actualWeightKg = p.actualWeightKg || Math.round((p.estWeightKg || 40) / 2)
      p.volumetricWeightKg = p.volumetricWeightKg || p.actualWeightKg + 3
      p.ewayBillNo = p.ewayBillNo || `1234567891${String(n).padStart(2, '0')}`
      p.packs = [1, 2].map((i) => ({ packId: `${p.docketNumber}${String(i).padStart(2, '0')}`, source: 'system', docket: null, ...(stage === DROP_STAGE.DONE ? { hubScanned: true } : {}) }))
      p.status = stage === DROP_STAGE.ON_WAY ? PICKUP_STATUS.PICKED_UP : PICKUP_STATUS.REACHED_MINI_HUB
      p.dropId = d.id
    })
    if (stage !== DROP_STAGE.ON_WAY) { d.arrivedAt = Date.now() - minsAgo * 60000; d.unloadRequestId = `UNL-${d.id.replace('DRP-', '')}` }
    if (stage === DROP_STAGE.DONE) { d.completedAt = Date.now() - (minsAgo - 35) * 60000; d.unloadedBy = 'Amit Chauhan' }
    drops.push(d)
  })
}
seedHubDemo()

// Demo values: the hub queue always keeps 5 vehicles waiting at the Udyog Vihar gate, so devs can see every case
// (long and short waits, 2 to 3 pickups each). When one is unloaded, the next one arrives to keep it at 5.
const DEMO_HUB = 'Gurugram Udyog Vihar Hub'
const DEMO_WAITING = 5
const DEMO_DRIVERS = [['speedex', 'drv-sunil'], ['bhiwandi', 'drv-dinesh'], ['nair', 'drv-joseph'], ['speedex', 'drv-mohan'], ['speedex', 'drv-imran']]
const DEMO_WAITS = [41, 13, 6, 28, 17, 34, 9]
const DEMO_CLIENTS = [
  ['Bewakoof Brands', 'Sanjay Gupta', 'Plot 31, Sector 37, Gurugram, Haryana'], ['Nykaa Fashion', 'Priya Sharma', 'Tower B, DLF Cyber City, Gurugram, Haryana'],
  ['Boat Lifestyle', 'Karan Mehta', 'Plot 9, IMT Manesar, Gurugram, Haryana'], ['Wakefit Innovations', 'Anil Reddy', 'Sector 18, Gurugram, Haryana'],
  ['Mamaearth', 'Rhea Kapoor', 'Udyog Vihar Phase 4, Gurugram, Haryana'], ['Sugar Cosmetics', 'Meera Shah', 'Sector 20, Gurugram, Haryana'],
  ['Purplle Beauty Pvt Ltd', 'Anjali Gupta', 'IMT Manesar, Gurugram, Haryana'], ['Zepto Dark Store', 'Suresh Yadav', 'Sector 14, Gurugram, Haryana'],
  ['FirstCry Warehouse', 'Deepak Rawat', 'Plot 3, Sector 5, IMT Manesar, Gurugram, Haryana'], ['Lenskart Solutions Pvt Ltd', 'Ramesh Kumar', 'Plot 14, Sector 18, Udyog Vihar, Gurugram, Haryana'],
]
let spawnN = 0
function spawnWaiting() {
  const k = spawnN++
  const [partnerId, driverId] = DEMO_DRIVERS[k % DEMO_DRIVERS.length]
  const driverName = PARTNER_USERS.find((u) => u.driverId === driverId)?.name || 'Driver'
  const minsAgo = DEMO_WAITS[k % DEMO_WAITS.length]
  const prsId = `PRS-${104 + k}`
  prsList.push({ id: prsId, partnerId, hubName: DEMO_HUB, generatedAt: 'Today, 9:30 AM', driverId, log: [{ text: `Auto-assigned to ${driverName}`, by: 'LT System', at: '9:30 AM' }] })
  const d = { id: `DRP-${prsId.replace('PRS-', '')}-1`, prsId, hubName: DEMO_HUB, pickupIds: [], stage: DROP_STAGE.ARRIVED, startedAt: Date.now() - (minsAgo + 30) * 60000, arrivedAt: Date.now() - minsAgo * 60000 }
  d.unloadRequestId = `UNL-${d.id.replace('DRP-', '')}`
  const count = 2 + (k % 2)
  for (let i = 0; i < count; i += 1) {
    const [client, who, address] = DEMO_CLIENTS[(k * 3 + i) % DEMO_CLIENTS.length]
    const n = 20 + k * 3 + i
    const docket = `48200${String(18300 + n * 7)}`
    const id = `PU-${10300 + k * 10 + i}`
    const parcels = 2 + ((k + i) % 2)
    pickups.push({
      id, prsId, sequence: i + 1, client, consignor: { name: who, phone: '98110 00000' }, address, city: 'Gurugram', slot: '10:00 AM – 12:00 PM',
      estWeightKg: 60, exception: null, status: PICKUP_STATUS.REACHED_MINI_HUB, dropId: d.id,
      docketNumber: docket, consignee: { name: DEMO_CONSIGNEES[n % DEMO_CONSIGNEES.length] }, packagesCount: parcels, actualWeightKg: 28 + n, volumetricWeightKg: 31 + n, ewayBillNo: `1234567892${String(n).padStart(2, '0')}`,
      packs: Array.from({ length: parcels }, (_, j) => ({ packId: `${docket}${String(j + 1).padStart(2, '0')}`, source: 'system', docket: null })),
    })
    d.pickupIds.push(id)
  }
  drops.push(d)
}
function topUpWaiting() {
  let waiting = drops.filter((d) => d.stage === DROP_STAGE.ARRIVED && d.hubName === DEMO_HUB).length
  while (waiting < DEMO_WAITING) { spawnWaiting(); waiting += 1 }
}
topUpWaiting()
// Kept for the old call sites: scan one specific pickup in.
export function scanAtMiniHub(id) {
  const p = getPickup(id)
  if (p && p.status === PICKUP_STATUS.PICKED_UP) p.status = PICKUP_STATUS.REACHED_MINI_HUB
  return p
}

export function reportException(id, { type, reason, note = '', photo = false, called = false, when = null }) {
  const p = getPickup(id)
  if (!p) return null
  const r = reasonById(reason)
  p.exception = { type, reason, reasonLabel: r ? r.label : '', note, photo, called, when, at: 'Just now' }
  return p
}

export function clearException(id) {
  const p = getPickup(id)
  if (p) p.exception = null
  return p
}
