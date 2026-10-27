// SLA breach = a pickup/delivery that is not done and whose promised time slot has already ended.
// Prototype clock is fixed (1:15 PM) so the demo always has breaches; replace with the real
// time and the real SLA from the backend.
export const DEMO_NOW_MIN = 13 * 60 + 15

function minutesOf(t) {
  const m = /(\d+):(\d+)\s*(AM|PM)/i.exec(t)
  if (!m) return null
  let h = Number(m[1]) % 12
  if (/PM/i.test(m[3])) h += 12
  return h * 60 + Number(m[2])
}

export const slotEnd = (slot) => minutesOf(slot.split('–')[1] || slot)

export function lateText(min) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return h ? `${h} hr${m ? ` ${m} min` : ''} late` : `${m} min late`
}

// Pickup SLA breaches across the partner's run sheets (done pickups never breach).
export function pickupBreaches(prsList, drivers, isDone) {
  return prsList.flatMap((r) => r.pickups
    .filter((p) => !isDone(p) && slotEnd(p.slot) != null && slotEnd(p.slot) < DEMO_NOW_MIN)
    .map((p) => ({ id: p.id, client: p.client, slot: p.slot, lateMin: DEMO_NOW_MIN - slotEnd(p.slot), runId: r.id, runState: r.state, driver: drivers.find((d) => d.driverId === r.driverId) || null, exception: p.exception || null, clientPhone: p.consignor?.phone || null })))
    .sort((a, b) => b.lateMin - a.lateMin)
}

// Placeholder delivery breaches (no delivery data yet): [client, slot, run id].
const DELIVERY_SLA = [
  ['Myntra · Sector 14', '11:00 AM – 12:30 PM', 'DRS-201'],
  ['Croma · Golf Course Rd', '12:00 PM – 1:00 PM', 'DRS-202'],
]
export function deliveryBreaches(prsList, drivers) {
  return DELIVERY_SLA.map(([client, slot, runId], i) => {
    const run = prsList.find((r) => r.id === runId)
    return { id: `DL-${i}`, client, slot, lateMin: DEMO_NOW_MIN - slotEnd(slot), runId, runState: run?.state, driver: drivers.find((d) => d.driverId === run?.driverId) || null, exception: null, clientPhone: '98100 00000' }
  }).sort((a, b) => b.lateMin - a.lateMin)
}

// Why is it late, and what can the partner do about it?
// kind: no_driver | off_duty | exception | not_started | delayed
export function diagnose(b) {
  if (!b.driver && b.runState === 'unassigned') return { kind: 'no_driver', reason: 'No driver is assigned to this run sheet' }
  if (b.driver && !b.driver.onDuty) return { kind: 'off_duty', reason: `${b.driver.name} went off duty` }
  if (b.exception) return { kind: 'exception', reason: `Problem reported${b.exception.note ? ` · ${b.exception.note}` : ''}` }
  if (b.runState === 'not_started') return { kind: 'not_started', reason: `${b.driver?.name ?? 'Driver'} hasn't started the run yet` }
  return { kind: 'delayed', reason: `${b.driver?.name ?? 'Driver'} is running behind` }
}
