import React from 'react'
import { ShieldCheck } from 'lucide-react'
import type { Lang, PreventionTip } from '../types'

interface Props {
  lang: Lang
  tips: PreventionTip[]
}

export const DiseasePrevention: React.FC<Props> = ({ lang, tips }) => {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#1b2420]">
          {lang === 'te' ? 'వ్యాధి నివారణ సూచనలు' : 'Disease Prevention'}
        </h1>
        <p className="text-sm text-[#55645c] mt-0.5">
          {lang === 'te'
            ? 'పంటకు వ్యాధులు రాకుండా ముందే పాటించాల్సిన సరళమైన జాగ్రత్తలు.'
            : 'Practical preventive practices to keep crops healthy before problems start.'}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {tips.map((tip) => (
          <div key={tip.id} className="cd-card p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#14532d]">
              <ShieldCheck className="h-4.5 w-4.5 shrink-0" />
              <h2 className="text-[15px] font-bold text-[#1b2420]">
                {lang === 'te' ? tip.title_te : tip.title_en}
              </h2>
            </div>
            <p className="text-sm text-[#55645c] leading-relaxed pl-6">
              {lang === 'te' ? tip.body_te : tip.body_en}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
