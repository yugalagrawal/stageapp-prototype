// Placeholder partner vehicle list for the Partner Home "idle vehicles" section.
// Today a vehicle only exists through its driver (directory.js); the real vehicle
// registry (type, owner, spare vehicles with no driver) is yet to be built.
const TYPES = {
  'HR 55 AB 1234': 'Tata Ace',
  'HR 26 CD 5678': 'Eicher 14 ft',
  'DL 1L AF 9021': 'Tata 407',
  'HR 38 EF 4410': 'Tata Ace',
}

// Typical payload per vehicle type (placeholder).
export const CAPACITY = { 'Tata Ace': '750 kg', 'Tata 407': '2.5 tonne', 'Eicher 14 ft': '4 tonne', 'Eicher 17 ft': '6 tonne' }

// Vehicles owned by the partner that currently have no driver.
const SPARE = {
  speedex: [
    { plate: 'HR 47 GH 2290', type: 'Eicher 17 ft' },
    { plate: 'HR 55 KL 7788', type: 'Tata 407' },
  ],
}

// drivers: partner drivers with their current run sheet (`prs`) for the selected view.
export function getPartnerVehicles(partnerId, drivers) {
  const owned = drivers.map((d) => ({ plate: d.vehicle, type: TYPES[d.vehicle] || 'Truck', driver: d }))
  const spare = (SPARE[partnerId] || []).map((v) => ({ ...v, driver: null }))
  return [...owned, ...spare]
}

// Placeholder tracking per vehicle: position on a 0–100 map grid + how we know it.
// source 'gps' = live ping, 'action' = last app action (arrived, started, delivered…).
// Replace with real GPS / last-event data when tracking is built.
const TRACKING = {
  'HR 55 AB 1234': { x: 30, y: 62, source: 'action', ago: '25 min', place: 'Udyog Vihar' },
  'HR 26 CD 5678': { x: 58, y: 38, source: 'gps', ago: '1 min', place: 'Sector 18, Gurugram' },
  'DL 1L AF 9021': { x: 18, y: 28, source: 'action', ago: '2 hr', place: 'Delhi border' },
  'HR 38 EF 4410': { x: 72, y: 66, source: 'gps', ago: '3 min', place: 'Sohna Road' },
  'HR 47 GH 2290': { x: 44, y: 78, source: 'action', ago: '4 hr', place: 'Manesar hub' },
  'HR 55 KL 7788': { x: 84, y: 24, source: 'action', ago: '1 day', place: 'Sector 37 hub' },
}

export const getTracking = (plate) => TRACKING[plate] || { x: 50, y: 50, source: 'action', ago: '—', place: 'Unknown' }

