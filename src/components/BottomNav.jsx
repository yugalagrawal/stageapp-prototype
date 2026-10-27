import { useLocation, useNavigate } from 'react-router-dom'
import { getPickups } from '../data/prs'
import NavBar from './NavBar'

const LEFT = [
  { to: '/home', label: 'Trips', icon: 'trip' },
  { to: '/route', label: 'Route', icon: 'route' },
]

export default function BottomNav() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const exceptionCount = getPickups().filter((p) => p.exception).length
  const right = [
    { to: '/exceptions', label: 'Exceptions', icon: 'alert', badge: exceptionCount },
    { to: '/pickup-history', label: 'History', icon: 'history' },
  ]
  return <NavBar left={LEFT} right={right} center={{ icon: 'scan', label: 'Scan', active: pathname === '/scan', onClick: () => navigate('/scan') }} />
}
