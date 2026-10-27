// Service areas by service type, as States / UTs (cities would be too many to list),
// with how many cities and pincodes the partner serves in each. Placeholder values.
export const AREAS = [
  { key: 'pickups', type: 'Pickups', items: [
    { name: 'Haryana', kind: 'State', cities: 6, pincodes: 18 },
    { name: 'Delhi', kind: 'UT', cities: 1, pincodes: 17 },
    { name: 'Uttar Pradesh', kind: 'State', cities: 2, pincodes: 7 },
  ] },
  { key: 'deliveries', type: 'Deliveries', items: [
    { name: 'Haryana', kind: 'State', cities: 4, pincodes: 10 },
    { name: 'Delhi', kind: 'UT', cities: 1, pincodes: 18 },
  ] },
  { key: 'longhaul', type: 'Long Haul', items: [
    { name: 'Haryana', kind: 'State', cities: 3, pincodes: 10 },
    { name: 'Rajasthan', kind: 'State', cities: 4, pincodes: 12 },
    { name: 'Gujarat', kind: 'State', cities: 3, pincodes: 8 },
    { name: 'Maharashtra', kind: 'State', cities: 5, pincodes: 14 },
  ] },
]
export const totalPincodes = (g) => g.items.reduce((n, i) => n + i.pincodes, 0)

