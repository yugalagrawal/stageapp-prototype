// Parcel lookup for the hub team: find a parcel by its 12-digit number or its docket number and tell where it is.
// Demo values: the grid position inside the hub is derived from the parcel number (the real app reads the slot
// that was scanned when the parcel was put away).
import { getEveryPickup, getDrop, getPrs, DROP_STAGE, PICKUP_STATUS } from './prs.js'
import { dropVehicle, clock } from './ltTeam.js'

export const digits = (s) => String(s || '').replace(/\D/g, '')
export const fmtParcel = (id) => String(id).replace(/(\d{4})(?=\d)/g, '$1 ').trim()
export const fmtDocketNo = (n) => (/^\d{10}$/.test(String(n)) ? `${String(n).slice(0, 3)} ${String(n).slice(3, 7)} ${String(n).slice(7)}` : String(n || '—'))

export const GRID_ZONES = ['A', 'B', 'C', 'D']
export const GRID_RACKS = 12
export function hubSlot(packId) {
  let h = 0
  for (const c of String(packId)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const zone = GRID_ZONES[h % 4]
  const rack = ((h >>> 3) % GRID_RACKS) + 1
  const level = ((h >>> 7) % 3) + 1
  return { zone, rack, level, label: `${zone}-${String(rack).padStart(2, '0')}-${level}` }
}

function docketOf(p, x) {
  const d = x.docket != null && p.dockets ? p.dockets[x.docket] : null
  if (d) return { number: d.docketNumber, consignee: d.consignee?.name, weight: d.actualWeightKg, vol: d.volumetricWeightKg, pkgs: d.packagesCount, eway: d.ewayBillNo }
  return { number: p.docketNumber, consignee: p.consignee?.name, weight: p.actualWeightKg, vol: p.volumetricWeightKg, pkgs: p.packagesCount || (p.packs || []).length, eway: p.ewayBillNo }
}

function record(p, x) {
  const d = p.dropId ? getDrop(p.dropId) : null
  const dk = docketOf(p, x)
  const hubName = d?.hubName || getPrs(p.prsId)?.hubName || '—'
  const veh = d ? dropVehicle(d) : null
  let status
  if (x.hubIssue) status = { key: 'issue', label: x.hubIssue === 'missing' ? 'Missing at hub' : 'Damaged at hub', tone: 'rose' }
  else if (!d) status = { key: 'vehicle', label: p.status === PICKUP_STATUS.PICKED_UP ? 'In the pickup vehicle' : 'With the driver', tone: 'amber' }
  else if (d.stage === DROP_STAGE.ON_WAY) status = { key: 'onway', label: 'On the way to hub', tone: 'sky' }
  else if (d.stage === DROP_STAGE.ARRIVED) status = x.hubScanned ? { key: 'unloading', label: 'Unloading', tone: 'orange' } : { key: 'gate', label: 'Waiting to unload', tone: 'orange' }
  else status = { key: 'athub', label: 'At hub', tone: 'emerald' }
  const stored = d?.stage === DROP_STAGE.DONE && x.hubScanned
  const reached = status.key === 'onway' ? 1 : status.key === 'gate' ? 2 : status.key === 'unloading' ? 3 : stored ? 5 : status.key === 'issue' ? 3 : 0
  const steps = [
    { label: 'Picked up from client', sub: `${p.client} · ${p.consignor?.name || ''}`, at: '' },
    { label: 'Dropped on the way to hub', sub: veh ? `${veh.plate} · ${veh.driver}` : 'Waiting for a drop trip', at: d ? clock(d.startedAt) : '' },
    { label: 'Arrived at hub', sub: hubName, at: d?.arrivedAt ? clock(d.arrivedAt) : '' },
    { label: 'Unloaded and scanned in', sub: d?.unloadedBy ? `by ${d.unloadedBy}` : 'By the hub team', at: d?.completedAt ? clock(d.completedAt) : '' },
    { label: 'Stored at grid', sub: stored ? hubSlot(x.packId).label : 'Position is given after put-away', at: '' },
  ].map((st, i) => ({ ...st, state: i < reached ? 'done' : i === reached ? 'now' : 'next' }))
  return {
    packId: x.packId, status, hubName, stored, steps, slot: stored ? hubSlot(x.packId) : null,
    docket: dk, client: p.client, consignor: p.consignor, pickupId: p.id, address: p.address, veh, drop: d,
    index: Math.max(1, (p.packs || []).indexOf(x) + 1), total: (p.packs || []).length,
  }
}

export function allParcels() {
  return getEveryPickup().flatMap((p) => (p.packs || []).filter((x) => x.packId).map((x) => record(p, x)))
}

// 6+ digits of a parcel number or a docket number.
export function findParcels(q) {
  const k = digits(q)
  if (k.length < 6) return []
  return allParcels().filter((r) => digits(r.packId).includes(k) || digits(r.docket.number).includes(k)).slice(0, 30)
}

// Latest parcels at (or coming to) a hub, for quick tries.
export function recentParcels(hub, n = 4) {
  return allParcels().filter((r) => !hub || r.hubName === hub).sort((a, b) => (b.drop?.arrivedAt || b.drop?.startedAt || 0) - (a.drop?.arrivedAt || a.drop?.startedAt || 0)).slice(0, n)
}
