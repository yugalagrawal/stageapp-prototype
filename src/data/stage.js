// Stage-app state mirrored from the dev build (resets on reload, like the rest of the prototype).
export const LANGUAGES = [
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { code: 'en', native: 'English', english: 'English' },
  { code: 'gu', native: 'ગુજરાતી', english: 'Gujarati' },
  { code: 'mr', native: 'मराठी', english: 'Marathi' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu' },
]

let language = null
export const getLanguage = () => language
export const setLanguage = (code) => { language = code }

let notifications = [
  { id: 'n1', icon: 'list', title: 'Run Sheet Generated', body: 'New run sheets assigned to your vehicle', time: '8:10 am', unread: true },
  { id: 'n2', icon: 'users', title: 'Driver Changed', body: 'Switched from Suresh to Ramesh', time: 'Yesterday', unread: true },
  { id: 'n3', icon: 'checkCircle', title: 'Pickups Done', body: 'All pickups completed on PRS-100', time: '21 Oct', unread: false },
]
export const getNotifications = () => notifications
export const unreadCount = () => notifications.filter((n) => n.unread).length
export const markAllRead = () => { notifications = notifications.map((n) => ({ ...n, unread: false })) }

// A driver can be linked to more than one partner ("My Partners" / "Choose Partner").
let currentPartner = null
export const getCurrentPartner = (fallback) => currentPartner || fallback
export const setCurrentPartner = (name) => { currentPartner = name }
export const PARTNER_CHOICES = (org) => [org, 'Bhiwandi Cargo Movers']
