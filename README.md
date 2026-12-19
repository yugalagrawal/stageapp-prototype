# FLOW — PTL Mobile App

A mobile product prototype for **LetsTransport's PTL (Part Truck Load) network** — the partner- and hub-facing app for field operations: logging in, running pickups, dropping parcels at mini hubs, and handling inbound at the hub.

Built and iterated by me as a Product Manager, using React + AI-assisted prototyping, rendered in a phone-shell for realistic on-device review with stakeholders. Talks to the same data model as the companion [FLOW Web Console](https://github.com/yugalagrawal/flow-web-console) prototype.

> This is a **prototype**, not the production app. All data (partners, pickups, hubs, sessions) is mocked for demonstration.

## Apps & roles

The build carries a few role-driven experiences off one login:

- **Driver / Partner** — pickups, drops and trips in the field
- **Hub Staff** — scan unload/load, ad-hoc vehicles with price approval, dockets
- **LT Team (Shift Executive)** — hub inbound and parcel operations

## Flows

- **Login & role-based home** — permission-driven modules per role
- **Pickup list & detail** — assigned pickups for the day
- **Driver pickup** — photo-first Start Pickup with geotag camera and sample guide
- **Pickup exceptions** — reason-first Reattempt / Cancel requests, Pickup Failed flow (reschedule, per-reason rules)
- **Mini-hub drop flow** — drop parcels any time (even mid-PRS), scan with Missing/Damaged flags, receipts, multiple drops per trip, "Arrived at Mini hub" handoff
- **Scan-to-docket** — scan packages against a pickup and review the generated docket
- **LT Team hub app** — inbound, unload scan, hub stock, parcel lookup (search, hub grid location, journey, docket details), sort-to-next-hub, issues & activity
- **Trips & pickup history**
- **Profile**

## Stack

React 19 · Vite · Tailwind CSS · React Router

## Running locally

```bash
npm install
npm run dev -- --port 5184
```

> Based on the dev's `app-stage-release.apk` (Flutter, PTL Stage). Demo login: `ravi@speedex.com` (driver) or `ops@speedex.com` (primary), OTP `123456`.
