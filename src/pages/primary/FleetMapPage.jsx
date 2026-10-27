import { useNavigate } from 'react-router-dom'
import { getPartner } from '../../data/session'
import { getPartnerOverview } from './shared'
import { getPartnerVehicles } from './vehiclesMock'
import { FleetMapFull } from './FleetMap'

// Full-screen fleet map, opened from "Track your fleet" on Home.
export default function FleetMapPage() {
  const navigate = useNavigate()
  const me = getPartner()
  const vehicles = getPartnerVehicles(me.partnerId, getPartnerOverview(me.partnerId).drivers)
  return (
    <div className="relative -mb-[22px] -mt-[54px] flex min-h-0 flex-1 flex-col bg-white pb-[22px] pt-[54px]">
      <FleetMapFull vehicles={vehicles} onBack={() => navigate(-1)} />
    </div>
  )
}
