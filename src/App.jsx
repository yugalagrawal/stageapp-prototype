import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import PhoneShell from './components/PhoneShell'
import Drawer from './components/Drawer'
import { DrawerProvider } from './context/DrawerContext'
import { getPartner, getSession, isDriver, isPrimary, isLt, can } from './data/session'
import TruckLoader from './components/TruckLoader'
import Login from './pages/Login'
import Home from './pages/Home'
import RoutePage from './pages/Route'
import Exceptions from './pages/Exceptions'
import PickupDetail from './pages/PickupDetail'
import CreateDocket from './pages/CreateDocket'
import DocketView from './pages/DocketView'
import PrintLabels from './pages/PrintLabels'
import LabelDockets from './pages/LabelDockets'
import ReportException from './pages/ReportException'
import DocketsPlan from './pages/DocketsPlan'
import ScanPackage from './pages/ScanPackage'
import MiniHubScan from './pages/MiniHubScan'
import DocketReview from './pages/DocketReview'
import PickupHistory from './pages/PickupHistory'
import Profile from './pages/Profile'
import RoleNotAvailable from './pages/RoleNotAvailable'
import PrimaryHome from './pages/primary/PrimaryHome'
import FleetMapPage from './pages/primary/FleetMapPage'
import Money from './pages/primary/Money'
import PartnerInfo from './pages/primary/PartnerInfo'
import ServiceMap from './pages/primary/ServiceMap'
import SlaBreaches from './pages/primary/SlaBreaches'
import DriverProfile from './pages/primary/DriverProfile'
import VehicleProfile from './pages/primary/VehicleProfile'
import ComingSoon from './pages/primary/ComingSoon'
import PrsList from './pages/primary/PrsList'
import PrsDetail from './pages/primary/PrsDetail'
import Drivers from './pages/primary/Drivers'
import AddDriver from './pages/primary/AddDriver'
import Teams from './pages/primary/Teams'
import PrimaryHistory from './pages/primary/PrimaryHistory'
import LtHome from './pages/lt/LtHome'
import Inbound from './pages/lt/Inbound'
import Unload from './pages/lt/Unload'
import Stock from './pages/lt/Stock'
import Lookup from './pages/lt/Lookup'
import Issues from './pages/lt/Issues'
import Activity from './pages/lt/Activity'
import LtProfile from './pages/lt/LtProfile'
import Language from './pages/Language'
import Notifications from './pages/Notifications'
import StartPickup from './pages/StartPickup'
import Partners from './pages/Partners'
import Permissions from './pages/Permissions'
import { permissionsDone } from './data/permissions'

function LoginGate() {
  return permissionsDone() || getSession() ? <Login /> : <Navigate to="/permissions" replace />
}

function RequireAuth({ children }) {
  return getPartner() ? children : <Navigate to="/login" replace />
}

function RequireDriver({ children }) {
  if (!getPartner()) return <Navigate to="/login" replace />
  return isDriver() ? children : <Navigate to="/home" replace />
}

// LT Team app: signed in as LT, and (for a module screen) that email has the permission from the console.
function RequireLt({ perm, children }) {
  if (!getSession()) return <Navigate to="/login" replace />
  if (!isLt()) return <Navigate to="/home" replace />
  return !perm || can(perm) ? children : <Navigate to="/lt" replace />
}

function RequirePrimary({ children }) {
  if (!getPartner()) return <Navigate to="/login" replace />
  return isPrimary() ? children : <Navigate to="/home" replace />
}

function HomeByRole() {
  if (!getPartner()) return <Navigate to="/login" replace />
  return isPrimary() ? <PrimaryHome /> : <Home />
}

function RequireSession({ children }) {
  return getSession() ? children : <Navigate to="/login" replace />
}

const SPLASH_MS = 2600

export default function App() {
  const [splash, setSplash] = useState('show') // 'show' | 'out' | 'done'
  useEffect(() => {
    const a = setTimeout(() => setSplash('out'), SPLASH_MS)
    const b = setTimeout(() => setSplash('done'), SPLASH_MS + 350)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [])

  return (
    <PhoneShell>
      {splash !== 'done' && (
        <div className={splash === 'out' ? 'flow-splash-out absolute inset-0 z-50' : 'absolute inset-0 z-50'}>
          <TruckLoader duration={SPLASH_MS - 200} label="Starting FLOW" />
        </div>
      )}
      <DrawerProvider>
        <Routes>
          <Route path="/permissions" element={<Permissions />} />
          <Route path="/login" element={<LoginGate />} />
          <Route path="/not-available" element={<RequireSession><RoleNotAvailable /></RequireSession>} />
          <Route path="/language" element={<RequireSession><Language /></RequireSession>} />
          <Route path="/notifications" element={<RequireSession><Notifications /></RequireSession>} />
          <Route path="/partners" element={<RequireDriver><Partners /></RequireDriver>} />
          <Route path="/pickup/:id/start" element={<RequireDriver><StartPickup /></RequireDriver>} />
          <Route path="/home" element={<HomeByRole />} />
          <Route path="/lt" element={<RequireLt><LtHome /></RequireLt>} />
          <Route path="/lt/inbound" element={<RequireLt perm="hub.inbound"><Inbound /></RequireLt>} />
          <Route path="/lt/unload/:id" element={<RequireLt perm="hub.inbound"><Unload /></RequireLt>} />
          <Route path="/lt/lookup" element={<RequireLt perm="hub.lookup"><Lookup /></RequireLt>} />
          <Route path="/lt/stock" element={<RequireLt perm="hub.stock"><Stock /></RequireLt>} />
          <Route path="/lt/issues" element={<RequireLt perm="hub.issues"><Issues /></RequireLt>} />
          <Route path="/lt/activity" element={<RequireLt><Activity /></RequireLt>} />
          <Route path="/lt/profile" element={<RequireLt><LtProfile /></RequireLt>} />
          <Route path="/coming-soon" element={<RequirePrimary><ComingSoon /></RequirePrimary>} />
          <Route path="/sla" element={<RequirePrimary><SlaBreaches /></RequirePrimary>} />
          <Route path="/service-map" element={<RequirePrimary><ServiceMap /></RequirePrimary>} />
          <Route path="/partner-info" element={<RequirePrimary><PartnerInfo /></RequirePrimary>} />
          <Route path="/money" element={<RequirePrimary><Money /></RequirePrimary>} />
          <Route path="/fleet-map" element={<RequirePrimary><FleetMapPage /></RequirePrimary>} />
          <Route path="/prs" element={<RequirePrimary><PrsList /></RequirePrimary>} />
          <Route path="/prs/:id" element={<RequirePrimary><PrsDetail /></RequirePrimary>} />
          <Route path="/drivers" element={<RequirePrimary><Drivers /></RequirePrimary>} />
          <Route path="/vehicles/:plate" element={<RequirePrimary><VehicleProfile /></RequirePrimary>} />
          <Route path="/drivers/:id" element={<RequirePrimary><DriverProfile /></RequirePrimary>} />
          <Route path="/drivers/new" element={<RequirePrimary><AddDriver /></RequirePrimary>} />
          <Route path="/teams" element={<RequirePrimary><Teams /></RequirePrimary>} />
          <Route path="/history" element={<RequirePrimary><PrimaryHistory /></RequirePrimary>} />
          <Route path="/route" element={<RequireDriver><RoutePage /></RequireDriver>} />
          <Route path="/exceptions" element={<RequireDriver><Exceptions /></RequireDriver>} />
          <Route path="/scan" element={<Navigate to="/home" replace />} />
          <Route path="/pickup/:id" element={<RequireDriver><PickupDetail /></RequireDriver>} />
          <Route path="/pickup/:id/dockets" element={<RequireDriver><DocketsPlan /></RequireDriver>} />
          <Route path="/pickup/:id/docket/:slot" element={<RequireDriver><DocketView /></RequireDriver>} />
          <Route path="/pickup/:id/details" element={<RequireDriver><CreateDocket /></RequireDriver>} />
          <Route path="/pickup/:id/labelling" element={<RequireDriver><LabelDockets /></RequireDriver>} />
          <Route path="/pickup/:id/print-labels" element={<RequireDriver><PrintLabels /></RequireDriver>} />
          <Route path="/pickup/:id/exception" element={<RequireDriver><ReportException /></RequireDriver>} />
          <Route path="/pickup/:id/scan" element={<RequireDriver><ScanPackage /></RequireDriver>} />
          <Route path="/pickup/:id/docket" element={<RequireDriver><DocketReview /></RequireDriver>} />
          <Route path="/mini-hub-scan" element={<RequireDriver><MiniHubScan /></RequireDriver>} />
          <Route path="/pickup-history" element={<RequireDriver><PickupHistory /></RequireDriver>} />
          <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
          <Route path="*" element={<Navigate to={getPartner() ? '/home' : '/login'} replace />} />
        </Routes>
        <Drawer />
      </DrawerProvider>
    </PhoneShell>
  )
}
