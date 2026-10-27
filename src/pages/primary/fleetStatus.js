// Fleet status of a driver, most urgent first (shared by Home and My Fleet).
export const FLEET = {
  running: { label: 'On a run', ring: 'ring-brand-orange', pill: 'bg-orange-50 text-brand-orange-dark', rank: 0 },
  ready: { label: 'Ready', ring: 'ring-emerald-500', pill: 'bg-emerald-50 text-emerald-700', rank: 1 },
  free: { label: 'Waiting', ring: 'ring-amber-400', pill: 'bg-amber-50 text-amber-700', rank: 2 },
  off: { label: 'Off duty', ring: 'ring-slate-300', pill: 'bg-slate-100 text-slate-500', rank: 3 },
}
export const fleetState = (d) => (!d.onDuty ? 'off' : d.prs?.state === 'in_progress' ? 'running' : d.prs ? 'ready' : 'free')
