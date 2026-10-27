import { isPrimary } from './session.js'
// Stage-app state mirrored from the dev build (resets on reload, like the rest of the prototype).
// Ordered by number of speakers; the picker moves the phone's language to the top.
export const LANGUAGES = [
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { code: 'en', native: 'English', english: 'English' },
  { code: 'bn', native: 'বাংলা', english: 'Bengali' },
  { code: 'mr', native: 'मराठी', english: 'Marathi' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil' },
  { code: 'gu', native: 'ગુજરાતી', english: 'Gujarati' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada' },
  { code: 'ml', native: 'മലയാളം', english: 'Malayalam' },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', english: 'Punjabi' },
]

// The phone's language if we support it, otherwise English.
export function deviceLanguage() {
  const code = (typeof navigator !== 'undefined' && navigator.language || '').slice(0, 2).toLowerCase()
  return LANGUAGES.some((l) => l.code === code) ? code : 'en'
}

let language = null
export const getLanguage = () => language
export const setLanguage = (code) => { language = code }

// type: urgent | work | money | info  ·  for: primary | driver  ·  to: where tapping it goes
let notifications = [
  { id: 'n1', for: 'primary', type: 'urgent', icon: 'alert', title: 'SLA breached', body: '4 pickups are past their time slot', time: '2:10 pm', day: 'Today', to: '/sla?mode=pickups', unread: true },
  { id: 'n2', for: 'primary', type: 'urgent', icon: 'alert', title: 'Driver went off duty', body: 'Ravi Kumar is off duty · PRS-101 needs a driver', time: '1:42 pm', day: 'Today', to: '/prs', unread: true },
  { id: 'n3', for: 'all', type: 'work', icon: 'list', title: 'Run sheet generated', body: 'New run sheets assigned to your vehicle', time: '8:10 am', day: 'Today', to: '/home', unread: true },
  { id: 'n4', for: 'primary', type: 'money', icon: 'rupee', title: 'Payout sent', body: '₹42,000 sent to bank ••4821', time: '6:30 pm', day: 'Yesterday', to: '/money', unread: false },
  { id: 'n5', for: 'all', type: 'info', icon: 'users', title: 'Driver changed', body: 'Switched from Suresh to Ramesh', time: '4:15 pm', day: 'Yesterday', to: '/home', unread: false },
  { id: 'n6', for: 'all', type: 'work', icon: 'checkCircle', title: 'Pickups done', body: 'All pickups completed on PRS-100', time: '5:50 pm', day: '21 Oct', to: '/home', unread: false },
]
const mine = () => notifications.filter((n) => n.for === 'all' || (n.for === 'primary') === isPrimary())
export const getNotifications = () => mine()
export const unreadCount = () => mine().filter((n) => n.unread).length
export const markAllRead = () => { notifications = notifications.map((n) => ({ ...n, unread: false })) }
export const markRead = (id) => { notifications = notifications.map((n) => (n.id === id ? { ...n, unread: false } : n)) }

// A driver can be linked to more than one partner ("My Partners" / "Choose Partner").
let currentPartner = null
export const getCurrentPartner = (fallback) => currentPartner || fallback
export const setCurrentPartner = (name) => { currentPartner = name }
export const PARTNER_CHOICES = (org) => [org, 'Bhiwandi Cargo Movers']
