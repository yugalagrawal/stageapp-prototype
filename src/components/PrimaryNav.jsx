import { useLocation, useNavigate } from 'react-router-dom'
import NavBar from './NavBar'

const LEFT = [
  { to: '/prs', label: 'Trips', icon: 'trip' },
  { to: '/drivers', label: 'My Fleet', icon: 'driver' },
]
const RIGHT = [
  { to: '/history', label: 'History', icon: 'history' },
  { to: '/money', label: 'Finance', icon: 'rupee' },
]

export default function PrimaryNav({ fresh }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return <NavBar left={LEFT} right={RIGHT} fresh={fresh} center={{ icon: 'home', label: 'Home', active: pathname === '/home', onClick: () => navigate('/home') }} />
}
