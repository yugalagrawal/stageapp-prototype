import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LANGUAGES, getLanguage, setLanguage } from '../data/stage'
import { ActionBar, Button } from '../components/ui'
import { HeroHeader } from '../components/ui'

// language_page.dart — "Choose Your Language", shown once after first sign-in and from the drawer.
export default function Language() {
  const navigate = useNavigate()
  const first = !getLanguage()
  const [sel, setSel] = useState(getLanguage() || 'en')

  function save() {
    setLanguage(sel)
    navigate('/home', { replace: true })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <HeroHeader title={first ? 'Choose Your Language' : 'Change Language'} subtitle="Select the language you're comfortable with" back={!first} onBack={() => navigate(-1)} icon="support" />
      <div className="flex-1 space-y-2 overflow-y-auto px-4 pb-4">
        {LANGUAGES.map((l) => (
          <button key={l.code} onClick={() => setSel(l.code)} className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left ${sel === l.code ? 'border-brand-orange bg-orange-50' : 'border-slate-200 bg-white'}`}>
            <span className={`h-[18px] w-[18px] rounded-full border-2 ${sel === l.code ? 'border-brand-orange bg-brand-orange ring-2 ring-inset ring-white' : 'border-slate-300'}`} />
            <span>
              <span className="block text-[17px] font-semibold text-slate-900">{l.native}</span>
              <span className="block text-xs text-slate-500">{l.english}</span>
            </span>
          </button>
        ))}
      </div>
      <ActionBar><Button block onClick={save}>Continue</Button></ActionBar>
    </div>
  )
}
