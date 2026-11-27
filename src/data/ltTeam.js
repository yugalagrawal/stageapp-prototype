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
  'hub.lookup': { label: 'Parcel lookup', sub: 'Find a parcel', icon: 'search', to: '/lt/lookup', live: true },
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

// Where a parcel goes next after this hub, so the sorter knows which lane to put it in. Demo values: the real app
// reads the next hub from the route plan; here it comes from the consignee's city.
const NEXT_HUB = {
  mumbai: 'Bhiwandi Hub', thane: 'Bhiwandi Hub', pune: 'Pune Chakan Hub', bengaluru: 'Bengaluru Hosur Road Hub', hyderabad: 'Hyderabad Medchal Hub',
  chennai: 'Chennai Sriperumbudur Hub', kolkata: 'Kolkata Dankuni Hub', delhi: 'Delhi Mundka Hub', noida: 'Noida Sector 63 Hub', ghaziabad: 'Ghaziabad Hub',
  faridabad: 'Faridabad Hub', gurugram: 'Gurugram Udyog Vihar Hub',
}
const HUB_COLORS = ['#1D4ED8', '#047857', '#7C3AED', '#BE185D', '#0E7490', '#B45309']
export function nextHubFor(p, x) {
  const dk = x.docket != null && p.dockets ? p.dockets[x.docket] : null
  const consignee = dk?.consignee?.name || p.consignee?.name || ''
  const city = consignee.includes(',') ? consignee.split(',').pop().trim() : ''
  const hub = NEXT_HUB[city.toLowerCase()] || (city ? `${city} Hub` : 'Next hub not set')
  let h = 0
  for (const c of hub) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return { hub, city, consignee, color: HUB_COLORS[h % HUB_COLORS.length] }
}
