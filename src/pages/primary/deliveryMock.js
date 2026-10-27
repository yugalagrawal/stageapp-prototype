// Placeholder DRS (delivery run sheet) data for the Partner Home swap view.
// Same shape as getPartnerOverview() so the Home renders either mode unchanged.
// Replace with the real DRS source when the delivery system is built.
import { getPartnerOverview } from './shared'

const RUNS = [
  { id: 'DRS-201', total: 9, done: 0, state: 'not_started', hubName: 'Gurugram Sector 14 delivery hub' },
  { id: 'DRS-202', total: 6, done: 3, state: 'in_progress', hubName: 'Manesar delivery hub' },
  { id: 'DRS-203', total: 4, done: 0, state: 'not_started', hubName: 'Gurugram Sector 37 delivery hub' },
  { id: 'DRS-204', total: 5, done: 0, state: 'unassigned', hubName: 'Udyog Vihar delivery hub' },
]

export function getDeliveryOverview(partnerId) {
  const base = getPartnerOverview(partnerId)
  const order = base.drivers.map((d) => d.driverId)
  const runs = RUNS.map((r, i) => ({
    ...r,
    driverId: r.state === 'unassigned' ? null : order[i] ?? null,
    pct: Math.round((r.done / r.total) * 100),
    exceptions: 0,
    weightKg: 40 + i * 25,
  }))
  const drivers = base.drivers.map((d) => ({ ...d, prs: runs.find((r) => r.driverId === d.driverId) || null }))
  const totalPickups = runs.reduce((s, r) => s + r.total, 0)
  const donePickups = runs.reduce((s, r) => s + r.done, 0)
  return {
    ...base,
    prsList: runs,
    drivers,
    unassigned: runs.filter((r) => r.state === 'unassigned'),
    exceptionList: [],
    onRun: drivers.filter((d) => d.prs?.state === 'in_progress').length,
    totalPickups,
    donePickups,
    pct: Math.round((donePickups / totalPickups) * 100),
  }
}
