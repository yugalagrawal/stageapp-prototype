// LT Team app: one structure for every LT role (Control Tower, Hub Ops, ...). Each LT user signs in with their
// letstransport.team email; the web console decides which modules (permissions) that email has, and the app only
// shows those. Home / Activity / Profile are the same for everyone; only the modules differ. Demo values.
import { getSession } from './session.js'
import { getPrs } from './prs.js'
import { PARTNER_USERS } from './directory.js'

export const LT_MODULES = {
  'hub.inbound': { label: 'Inbound', sub: 'Unload vehicles', icon: 'truck', to: '/lt/inbound', live: true },
  'hub.stock': { label: 'Hub stock', sub: 'Parcels at hub', icon: 'box', to: '/lt/stock', live: true },
  'hub.issues': { label: 'Issues', sub: 'Missing or damaged', icon: 'alert', to: '/lt/issues', live: true },
  'hub.loading': { label: 'Loading', sub: 'Load vehicles', icon: 'swap', live: false },
  'hub.lookup': { label: 'Parcel lookup', sub: 'Find a parcel', icon: 'search', live: false },
}

export function myModules() {
  const perms = getSession()?.permissions || []
  return perms.filter((k) => LT_MODULES[k]).map((k) => ({ key: k, ...LT_MODULES[k] }))
}

// Vehicle and driver behind a drop.
export function dropVehicle(d) {
  const prs = getPrs(d.prsId)
  const u = PARTNER_USERS.find((x) => x.driverId && x.driverId === prs?.driverId)
  return { plate: u?.vehicle || '—', driver: u?.name || '—', phone: u?.mobile || '', partner: u?.org || '' }
}

export const minsSince = (t) => Math.max(0, Math.floor((Date.now() - t) / 60000))
export const clock = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
