import { useLocation, useNavigate } from 'react-router-dom'
import { getPickups } from '../data/prs'
import NavBar from './NavBar'

export default function BottomNav({ fresh }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const exceptionCount = getPickups().filter((p) => p.exception).length
  const left = [
    { to: '/route', label: 'Route', icon: 'route' },
    { to: '/exceptions', label: 'Exceptions', icon: 'alert', badge: exceptionCount },
  ]
  const right = [
    { to: '/pickup-history', label: 'History', icon: 'history' },
    { to: '/profile', label: 'Profile', icon: 'user' },
  ]
  return <NavBar left={left} right={right} fresh={fresh} center={{ icon: 'home', label: 'Home', active: pathname === '/home', onClick: () => navigate('/home') }} />
}
