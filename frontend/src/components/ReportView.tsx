import React, { useState } from 'react'
import {
  AlertTriangle,
  BellPlus,
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Leaf,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Zap,
} from 'lucide-react'
import type { DiseaseReport, Lang } from '../types'
import { VoicePlayer } from './VoicePlayer'

interface Props {
  report: DiseaseReport
  lang: Lang
  onSaveReminder?: (report: DiseaseReport) => void
  onAddTimeline?: (report: DiseaseReport) => void
  onConsultExpert?: (report: DiseaseReport) => void
}

export const ReportView: React.FC<Props> = ({
  report,
  lang,
  onSaveReminder,
  onAddTimeline,
  onConsultExpert,
}) => {
  const [showOverlay, setShowOverlay] = useState(true)
  const s = lang === 'te' ? report.sections_te : report.sections_en
  const pct = Math.round((report.confidence || 0) * 100)

  const severityLabel =
    report.severity === 'high'
      ? { te: 'ఎక్కువ తీవ్రత', en: 'High Severity', cls: 'bg-red-50 text-red-700' }
      : report.severity === 'moderate'
      ? { te: 'మధ్యస్థ తీవ్రత', en: 'Moderate Severity', cls: 'bg-amber-50 text-amber-800' }
      : { te: 'తక్కువ తీవ్రత', en: 'Low Severity', cls: 'bg-[#eef3ef] text-[#14532d]' }

  const speechTe = [
    `${report.crop_name_te} పంటలో అనుమానిత సమస్య: ${report.disease_name_te}.`,
    `లక్షణాలు: ${report.sections_te.B_symptoms}`,
    `వెంటనే చేయాల్సినవి: ${report.sections_te.D_immediate_actions}`,
    `గమనిక: ${report.uncertainty_note_te}`,
  ].join(' ')

  const speechEn = [
    `Possible issue in ${report.crop_name_en}: ${report.disease_name_en}.`,
    `Symptoms: ${report.sections_en.B_symptoms}`,
    `Immediate actions: ${report.sections_en.D_immediate_actions}`,
    `Note: ${report.uncertainty_note_en}`,
  ].join(' ')

  const structuredBlocks = [
    {
      num: '3',
      title: lang === 'te' ? 'కనిపించే లక్షణాలు' : 'Visible Symptoms',
      icon: Stethoscope,
      body: s.B_symptoms,
    },
    {
      num: '4',
      title: lang === 'te' ? 'వ్యాధి రావడానికి కారణాలు' : 'Possible Causes',
      icon: HelpCircle,
      body: s.C_causes,
    },
    {
      num: '5',
      title: lang === 'te' ? 'వెంటనే తీసుకోవాల్సిన చర్యలు' : 'Immediate Actions',
      icon: Zap,
      body: s.D_immediate_actions,
    },
    {
      num: '6',
      title: lang === 'te' ? 'ధృవీకరించిన చికిత్స & మందుల సూచనలు' : 'Verified Treatment Recommendations',
      icon: CheckCircle2,
      body: `${s.E_treatment_methods}\n\n${s.F_medicines}\n\n${s.G_usage_instructions}`,
    },
    {
      num: '7',
      title: lang === 'te' ? 'పాటించాల్సిన జాగ్రత్తలు' : 'Precautions',
      icon: ShieldAlert,
      body: s.H_precautions,
    },
    {
      num: '8',
      title: lang === 'te' ? 'వ్యాధి నివారణ సూచనలు' : 'Disease Prevention Guidance',
      icon: ShieldCheck,
      body: `${s.I_prevent_spread}\n\n${s.J_future_prevention}`,
    },
  ]

  return (
    <div className="space-y-5">
      {report.is_demo && (
        <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <span>{lang === 'te' ? report.demo_notice_te : report.demo_notice_en}</span>
        </div>
      )}

      {/* 1. Disease Name & 2. Confidence / Uncertainty */}
      <div className="cd-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1d6f42]">
            <Leaf className="h-3.5 w-3.5" />
            {lang === 'te' ? report.crop_name_te : report.crop_name_en}
          </span>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${severityLabel.cls}`}>
            {lang === 'te' ? severityLabel.te : severityLabel.en}
          </span>
        </div>

        <div>
          <div className="text-xs font-medium text-[#55645c]">
            {lang === 'te' ? '1. అనుమానిత వ్యాధి పేరు' : '1. Possible Disease Name'}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#1b2420] mt-0.5 leading-snug">
            {lang === 'te' ? report.disease_name_te : report.disease_name_en}
          </h2>
          {report.scientific_name && (
            <p className="text-xs italic text-[#55645c] mt-0.5">{report.scientific_name}</p>
          )}
        </div>

        {/* Confidence & Uncertainty */}
        <div className="rounded-xl bg-[#f7f8f6] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1b2420]">
            <span>{lang === 'te' ? '2. గుర్తింపు నమ్మకం (నిర్ధారణ కాదు)' : '2. Identification Confidence (Not Confirmed)'}</span>
            <span className="text-[#14532d]">{pct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white overflow-hidden">
            <div className="h-full rounded-full bg-[#1d6f42]" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-[#55645c] leading-relaxed">
            {lang === 'te' ? report.uncertainty_note_te : report.uncertainty_note_en}
          </p>
        </div>

        {/* Voice Playback */}
        <VoicePlayer textTe={speechTe} textEn={speechEn} defaultLang={lang} />

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2 pt-1">
          {onSaveReminder && (
            <button
              type="button"
              onClick={() => onSaveReminder(report)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef3ef] px-3.5 py-2 text-xs font-semibold text-[#14532d] hover:bg-[#e1eae3] transition"
            >
              <BellPlus className="h-3.5 w-3.5" />
              {lang === 'te' ? 'రిమైండర్' : 'Reminder'}
            </button>
          )}
          {onAddTimeline && (
            <button
              type="button"
              onClick={() => onAddTimeline(report)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f7f8f6] px-3.5 py-2 text-xs font-semibold text-[#1b2420] hover:bg-[#eef3ef] transition"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              {lang === 'te' ? 'టైమ్‌లైన్‌లో చేర్చండి' : 'Log Observation'}
            </button>
          )}
          {onConsultExpert && (
            <button
              type="button"
              onClick={() => onConsultExpert(report)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532d] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#104224] transition"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              {lang === 'te' ? 'నిపుణుడిని సంప్రదించండి' : 'Consult Expert'}
            </button>
          )}
        </div>
      </div>

      {/* Analyzed Image with Optional Region Overlay */}
      {report.image_data_url && (
        <div className="cd-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1b2420]">
              {lang === 'te' ? 'పరిశీలించిన ఫోటో' : 'Analyzed Photograph'}
            </h3>
            {report.affected_regions?.length > 0 && (
              <button
                type="button"
                onClick={() => setShowOverlay((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#eef3ef] px-2.5 py-1 text-xs font-medium text-[#14532d]"
              >
                {showOverlay ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showOverlay
                  ? (lang === 'te' ? 'మార్కులు దాచు' : 'Hide Marks')
                  : (lang === 'te' ? 'మార్కులు చూపు' : 'Show Marks')}
              </button>
            )}
          </div>
          <div className="relative mx-auto max-w-lg overflow-hidden rounded-xl bg-[#f7f8f6]">
            <img src={report.image_data_url} alt={report.crop_name_en} className="block w-full h-auto max-h-[340px] object-contain" />
            {showOverlay &&
              report.affected_regions?.map((reg, idx) => (
                <div
                  key={idx}
                  style={{
                    left: `${reg.x_pct}%`,
                    top: `${reg.y_pct}%`,
                    width: `${reg.w_pct}%`,
                    height: `${reg.h_pct}%`,
                  }}
                  className="pointer-events-none absolute border-2 border-amber-400 bg-amber-400/15 rounded"
                />
              ))}
          </div>
          {report.visual_findings_te?.length > 0 && (
            <p className="text-xs text-[#55645c] leading-relaxed">
              {(lang === 'te' ? report.visual_findings_te : report.visual_findings_en).join(' ')}
            </p>
          )}
        </div>
      )}

      {/* Clean Structured Sections 3–8 */}
      <div className="cd-card p-6 space-y-6">
        {structuredBlocks.map((block) => {
          const Icon = block.icon
          return (
            <div key={block.num} className="space-y-1.5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#14532d]">
                <Icon className="h-4 w-4 shrink-0" />
                <span>
                  {block.num}. {block.title}
                </span>
              </h3>
              <p className="pl-6 text-sm text-[#1b2420] leading-relaxed whitespace-pre-line">
                {block.body}
              </p>
            </div>
          )
        })}

        {/* Similar Diseases & Follow-up note */}
        {(report.similar_diseases_te?.length > 0 || report.followup_questions_te?.length > 0) && (
          <div className="rounded-xl bg-[#f7f8f6] p-4 grid gap-4 md:grid-cols-2">
            {report.similar_diseases_te?.length > 0 && (
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#1b2420]">
                  {lang === 'te' ? 'ఇలాంటి ఇతర వ్యాధులతో తేడా' : 'Similar-Looking Diseases'}
                </div>
                {(lang === 'te' ? report.similar_diseases_te : report.similar_diseases_en).map((d, i) => (
                  <p key={i} className="text-xs text-[#55645c] leading-relaxed">• {d}</p>
                ))}
              </div>
            )}
            {report.followup_questions_te?.length > 0 && (
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#1b2420]">
                  {lang === 'te' ? 'అదనపు ప్రశ్నలు' : 'Follow-Up Questions'}
                </div>
                {(lang === 'te' ? report.followup_questions_te : report.followup_questions_en).map((q, i) => (
                  <p key={i} className="text-xs text-[#55645c] leading-relaxed">• {q}</p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
