import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import TopBar from '../components/TopBar'
import Icon from '../components/Icon'
import { ActionBar, Button, Card } from '../components/ui'
import { getPickup, startPickup } from '../data/prs'

// start_pickup_page.dart — "Confirm Start" with location + site photo.
export default function StartPickup() {
  const { id } = useParams()
  const navigate = useNavigate()
  const p = getPickup(id)
  const [photo, setPhoto] = useState(false)
  if (!p) return null

  function confirm() {
    startPickup(id)
    navigate(`/pickup/${id}/details`, { replace: true })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TopBar title="Start pickup" subtitle={`${p.id} · Stop ${p.sequence}`} back />
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        <Card className="p-4">
          <p className="text-[15px] font-semibold text-slate-900">{p.client}</p>
          <p className="mt-0.5 text-[13px] text-slate-500">{p.address}</p>
        </Card>
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-800">
          <Icon name="pin" className="h-5 w-5" />
          <span className="text-[13px] font-medium">Location captured · within 40 m of the pickup site</span>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-slate-600">Site Photo <span className="font-normal text-slate-400">(optional)</span></p>
          <button onClick={() => setPhoto(!photo)} className={`flex h-32 w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed text-sm font-semibold ${photo ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-300 bg-white text-slate-600'}`}>
            <Icon name={photo ? 'checkCircle' : 'plus'} className="h-6 w-6" />
            {photo ? 'Captured On Site · Retake Photo' : 'Add A Photo'}
          </button>
        </div>
      </div>
      <ActionBar><Button block onClick={confirm}>Confirm Start</Button></ActionBar>
    </div>
  )
}
