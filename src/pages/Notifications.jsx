import { useState } from 'react'
import TopBar from '../components/TopBar'
import Icon from '../components/Icon'
import { EmptyState } from '../components/ui'
import { getNotifications, markAllRead } from '../data/stage'

// driver_notifications_page.dart
export default function Notifications() {
  const [, force] = useState(0)
  const items = getNotifications()
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TopBar title="Notifications" back right={items.some((n) => n.unread) && (
        <button onClick={() => { markAllRead(); force((n) => n + 1) }} className="text-[13px] font-semibold text-brand-orange">Mark All Read</button>
      )} />
      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {items.length === 0 && <EmptyState icon="bell" title="No notifications yet" />}
        {items.map((n) => (
          <div key={n.id} className={`flex gap-3 rounded-2xl border bg-white p-3.5 ${n.unread ? 'border-orange-200' : 'border-slate-200 opacity-75'}`}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"><Icon name={n.icon} className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                <span className="text-[11px] text-slate-400">{n.time}</span>
              </span>
              <span className="mt-0.5 block text-[13px] text-slate-500">{n.body}</span>
            </span>
            {n.unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-orange" />}
          </div>
        ))}
      </div>
    </div>
  )
}
