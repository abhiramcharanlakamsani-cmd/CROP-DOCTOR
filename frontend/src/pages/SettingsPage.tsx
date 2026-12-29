import React from 'react'
import { CheckCircle2, Info } from 'lucide-react'
import type { District, HealthStatus, Lang } from '../types'

interface Props {
  lang: Lang
  onChangeLang: (lang: Lang) => void
  farmerName: string
  onChangeFarmerName: (name: string) => void
  districts: District[]
  selectedDistrict: string
  onSelectDistrict: (id: string) => void
  health: HealthStatus | null
}

export const SettingsPage: React.FC<Props> = ({
  lang,
  onChangeLang,
  farmerName,
  onChangeFarmerName,
  districts,
  selectedDistrict,
  onSelectDistrict,
  health,
}) => {
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-[#1b2420]">
          {lang === 'te' ? 'సెట్టింగ్‌లు' : 'Settings'}
        </h1>
        <p className="text-sm text-[#55645c] mt-0.5">
          {lang === 'te'
            ? 'మీ పేరు, భాష మరియు ప్రాంతాన్ని ఇక్కడ నమోదు చేయండి.'
            : 'Enter your profile name, preferred language, and location.'}
        </p>
      </div>

      <div className="cd-card p-6 space-y-5">
        <div>
          <label className="block text-xs font-semibold text-[#55645c] mb-1.5">
            {lang === 'te' ? 'రైతు పేరు' : 'Farmer Name'}
          </label>
          <input
            type="text"
            value={farmerName}
            onChange={(e) => onChangeFarmerName(e.target.value)}
            placeholder={lang === 'te' ? 'మీ పేరు నమోదు చేయండి' : 'Enter your name'}
            className="w-full rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#55645c] mb-1.5">
            {lang === 'te' ? 'యాప్ భాష' : 'Interface Language'}
          </label>
          <div className="inline-flex rounded-xl bg-[#f7f8f6] p-1 text-sm font-semibold">
            <button
              type="button"
              onClick={() => onChangeLang('te')}
              className={`rounded-lg px-4 py-2 transition ${lang === 'te' ? 'bg-[#14532d] text-white' : 'text-[#55645c]'}`}
            >
              తెలుగు
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`rounded-lg px-4 py-2 transition ${lang === 'en' ? 'bg-[#14532d] text-white' : 'text-[#55645c]'}`}
            >
              English
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#55645c] mb-1.5">
            {lang === 'te' ? 'మీ ప్రాంతం / జిల్లా' : 'Location / District'}
          </label>
          <select
            value={selectedDistrict}
            onChange={(e) => onSelectDistrict(e.target.value)}
            className="w-full rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]"
          >
            <option value="">
              {lang === 'te' ? 'జిల్లాను ఎంచుకోండి...' : 'Select district...'}
            </option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {lang === 'te' ? d.name_te : d.name_en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Honest AI Service Status */}
      <div className="cd-card p-6 space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1b2420]">
          {health?.ai_configured ? (
            <CheckCircle2 className="h-4.5 w-4.5 text-[#1d6f42]" />
          ) : (
            <Info className="h-4.5 w-4.5 text-amber-600" />
          )}
          {lang === 'te' ? 'AI సేవా స్థితి' : 'AI Service Status'}
        </div>
        <p className="text-sm text-[#55645c] leading-relaxed">
          {health?.ai_configured
            ? (lang === 'te'
                ? `లైవ్ AI కనెక్ట్ చేయబడింది (${health.model}).`
                : `Live AI connected (${health.model}).`)
            : (lang === 'te'
                ? 'లైవ్ AI సేవ ప్రస్తుతం కాన్ఫిగర్ చేయబడలేదు. ఫోటో విశ్లేషణ మరియు AI సమాధానాల కోసం backend/.env లో GEMINI_API_KEY జోడించండి.'
                : 'Live AI is not configured yet. Add GEMINI_API_KEY in backend/.env to enable real image analysis and AI responses.')}
        </p>
      </div>
    </div>
  )
}
