import React, { useMemo, useState } from 'react'
import {
  CalendarClock,
  GitCompareArrows,
  Leaf,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { api } from '../lib/api'
import type { CropOption, DiseaseReport, Lang, TimelineEvent } from '../types'
import { ReportView } from '../components/ReportView'

interface Props {
  lang: Lang
  reports: DiseaseReport[]
  timeline: TimelineEvent[]
  crops: CropOption[]
  onRefresh: () => void
  onSaveReminder: (report: DiseaseReport) => void
  onAddTimelineFromReport: (report: DiseaseReport) => void
  onConsultExpert: (report: DiseaseReport) => void
  onNotify: (type: 'success' | 'error', msg: string) => void
}

export const CropHistory: React.FC<Props> = ({
  lang,
  reports,
  timeline,
  crops,
  onRefresh,
  onSaveReminder,
  onAddTimelineFromReport,
  onConsultExpert,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'reports' | 'compare' | 'timeline'>('reports')
  const [search, setSearch] = useState('')
  const [activeReport, setActiveReport] = useState<DiseaseReport | null>(null)
  const [compareIds, setCompareIds] = useState<string[]>([])

  const [obsCrop, setObsCrop] = useState('')
  const [obsTitle, setObsTitle] = useState('')
  const [obsDetail, setObsDetail] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return reports
    return reports.filter(
      (r) =>
        r.crop_name_te?.toLowerCase().includes(q) ||
        r.crop_name_en?.toLowerCase().includes(q) ||
        r.disease_name_te?.toLowerCase().includes(q) ||
        r.disease_name_en?.toLowerCase().includes(q) ||
        r.farmer_notes?.toLowerCase().includes(q)
    )
  }, [reports, search])

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 2) return [prev[1], id]
      return [...prev, id]
    })
  }

  const handleDelete = async (id: string) => {
    try {
      await api.deleteReport(id)
      onRefresh()
      onNotify('success', lang === 'te' ? 'నివేదిక తొలగించబడింది.' : 'Report deleted.')
    } catch (e: any) {
      onNotify('error', e.message)
    }
  }

  const handleAddObservation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!obsTitle.trim()) return
    try {
      const cropObj = crops.find((c) => c.name_te === obsCrop)
      await api.addTimelineEvent({
        crop_name_te: obsCrop,
        crop_name_en: cropObj?.name_en || obsCrop,
        title_te: obsTitle.trim(),
        details_te: obsDetail.trim(),
        severity: 'low',
      })
      setObsTitle('')
      setObsDetail('')
      onRefresh()
      onNotify('success', lang === 'te' ? 'పరిశీలన నమోదు చేయబడింది.' : 'Observation saved.')
    } catch (err: any) {
      onNotify('error', err.message)
    }
  }

  const compareA = reports.find((r) => r.id === compareIds[0])
  const compareB = reports.find((r) => r.id === compareIds[1])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1b2420]">
            {lang === 'te' ? 'నా పంటల చరిత్ర' : 'My Crop History'}
          </h1>
          <p className="text-sm text-[#55645c] mt-0.5">
            {lang === 'te'
              ? 'పాత నివేదికలు, పోలిక మరియు పంట ఆరోగ్య టైమ్‌లైన్.'
              : 'Past reports, side-by-side comparison, and Crop Health Timeline.'}
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-white p-1 shadow-sm text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSubTab('reports')}
            className={`rounded-lg px-3.5 py-2 transition ${subTab === 'reports' ? 'bg-[#14532d] text-white' : 'text-[#55645c]'}`}
          >
            {lang === 'te' ? 'నివేదికలు' : 'Reports'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('compare')}
            className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-2 transition ${subTab === 'compare' ? 'bg-[#14532d] text-white' : 'text-[#55645c]'}`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            {lang === 'te' ? 'పోల్చండి' : 'Compare'}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('timeline')}
            className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-2 transition ${subTab === 'timeline' ? 'bg-[#14532d] text-white' : 'text-[#55645c]'}`}
          >
            <CalendarClock className="h-3.5 w-3.5" />
            {lang === 'te' ? 'టైమ్‌లైన్' : 'Timeline'}
          </button>
        </div>
      </div>

      {activeReport && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-3 sm:p-6">
          <div className="mx-auto max-w-3xl rounded-2xl bg-[#f7f8f6] p-4 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-bold text-[#1b2420]">
                {lang === 'te' ? 'వ్యాధి నివేదిక' : 'Disease Report'}
              </span>
              <button
                type="button"
                onClick={() => setActiveReport(null)}
                className="rounded-lg bg-white p-2 text-[#1b2420] shadow-sm"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ReportView
              report={activeReport}
              lang={lang}
              onSaveReminder={onSaveReminder}
              onAddTimeline={onAddTimelineFromReport}
              onConsultExpert={(r) => {
                setActiveReport(null)
                onConsultExpert(r)
              }}
            />
          </div>
        </div>
      )}

      {subTab === 'reports' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-[#55645c] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'te' ? 'వెతకండి...' : 'Search...'}
              className="w-full rounded-xl bg-white pl-10 pr-4 py-2.5 text-sm shadow-sm text-[#1b2420]"
            />
          </div>

          {compareIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#eef3ef] px-4 py-2.5 text-xs font-semibold text-[#14532d]">
              <span>
                {lang === 'te'
                  ? `పోలికకు ${compareIds.length}/2 ఎంచుకోబడ్డాయి`
                  : `${compareIds.length}/2 selected`}
              </span>
              <div className="flex gap-2">
                {compareIds.length === 2 && (
                  <button
                    type="button"
                    onClick={() => setSubTab('compare')}
                    className="rounded-lg bg-[#14532d] px-3 py-1 text-white"
                  >
                    {lang === 'te' ? 'పోల్చండి' : 'Compare'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="rounded-lg bg-white px-2.5 py-1 text-[#1b2420]"
                >
                  {lang === 'te' ? 'క్లియర్' : 'Clear'}
                </button>
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="cd-card p-10 text-center text-sm text-[#55645c]">
              {lang === 'te' ? 'ఇప్పటివరకు ఎలాంటి నివేదికలు లేవు.' : 'No reports saved yet.'}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((r) => {
                const selected = compareIds.includes(r.id)
                return (
                  <div
                    key={r.id}
                    className={`cd-card p-4 flex flex-col gap-3 transition ${selected ? 'ring-2 ring-[#1d6f42]' : ''}`}
                  >
                    <div className="flex gap-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#eef3ef] flex items-center justify-center">
                        {r.image_data_url ? (
                          <img src={r.image_data_url} alt={r.crop_name_en} className="h-full w-full object-cover" />
                        ) : (
                          <Leaf className="h-6 w-6 text-[#1d6f42]" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-[#1d6f42]">
                            {lang === 'te' ? r.crop_name_te : r.crop_name_en}
                          </span>
                          <span className="text-[#55645c]">
                            {r.created_at ? new Date(r.created_at).toLocaleDateString('te-IN') : ''}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[#1b2420] mt-0.5 truncate">
                          {lang === 'te' ? r.disease_name_te : r.disease_name_en}
                        </h3>
                        <div className="text-[11px] text-[#55645c] mt-0.5">
                          {r.district || ''} {r.is_demo ? `• ${lang === 'te' ? 'నమూనా' : 'Demo'}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveReport(r)}
                        className="rounded-lg bg-[#14532d] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#104224]"
                      >
                        {lang === 'te' ? 'నివేదిక చూడండి' : 'View Report'}
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleCompare(r.id)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                            selected ? 'bg-[#eef3ef] text-[#14532d]' : 'bg-[#f7f8f6] text-[#55645c]'
                          }`}
                        >
                          {selected ? (lang === 'te' ? 'ఎంచుకోబడింది' : 'Selected') : (lang === 'te' ? 'పోలిక' : 'Compare')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(r.id)}
                          className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          aria-label="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'compare' && (
        <div className="cd-card p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1b2420]">
            {lang === 'te' ? 'రెండు నివేదికల పోలిక' : 'Compare Reports'}
          </h2>
          {compareA && compareB ? (
            <div className="grid gap-5 md:grid-cols-2">
              {[compareA, compareB].map((r) => (
                <div key={r.id} className="rounded-xl bg-[#f7f8f6] p-4 space-y-2">
                  {r.image_data_url && (
                    <img src={r.image_data_url} alt={r.crop_name_en} className="h-40 w-full object-cover rounded-lg" />
                  )}
                  <div className="text-xs font-semibold text-[#1d6f42]">
                    {lang === 'te' ? r.crop_name_te : r.crop_name_en} • {r.created_at ? new Date(r.created_at).toLocaleDateString('te-IN') : ''}
                  </div>
                  <div className="text-base font-bold text-[#1b2420]">
                    {lang === 'te' ? r.disease_name_te : r.disease_name_en}
                  </div>
                  <div className="text-xs text-[#55645c]">
                    {lang === 'te' ? 'తీవ్రత:' : 'Severity:'} {r.severity} • {Math.round(r.confidence * 100)}%
                  </div>
                  <p className="text-xs text-[#1b2420] leading-relaxed">
                    {lang === 'te' ? r.sections_te.D_immediate_actions : r.sections_en.D_immediate_actions}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#55645c]">
              {lang === 'te'
                ? 'పోల్చడానికి "నివేదికలు" విభాగంలో 2 నివేదికలను ఎంచుకోండి.'
                : 'Select 2 reports in the Reports tab to compare them side by side.'}
            </p>
          )}
        </div>
      )}

      {subTab === 'timeline' && (
        <div className="space-y-5 max-w-3xl">
          <form onSubmit={handleAddObservation} className="cd-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#1b2420] flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-[#1d6f42]" />
              {lang === 'te' ? 'కొత్త పరిశీలన జోడించండి' : 'Add Observation'}
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <select
                value={obsCrop}
                onChange={(e) => setObsCrop(e.target.value)}
                className="rounded-xl bg-[#f7f8f6] px-3 py-2 text-sm text-[#1b2420]"
              >
                <option value="">{lang === 'te' ? 'పంటను ఎంచుకోండి...' : 'Select crop...'}</option>
                {crops.map((c) => (
                  <option key={c.id} value={c.name_te}>
                    {lang === 'te' ? c.name_te : c.name_en}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={obsTitle}
                onChange={(e) => setObsTitle(e.target.value)}
                placeholder={lang === 'te' ? 'పరిశీలన శీర్షిక' : 'Observation title'}
                className="sm:col-span-2 rounded-xl bg-[#f7f8f6] px-3.5 py-2 text-sm text-[#1b2420]"
                required
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={obsDetail}
                onChange={(e) => setObsDetail(e.target.value)}
                placeholder={lang === 'te' ? 'వివరాలు (ఐచ్ఛికం)...' : 'Details (optional)...'}
                className="flex-1 rounded-xl bg-[#f7f8f6] px-3.5 py-2 text-sm text-[#1b2420]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#14532d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#104224]"
              >
                {lang === 'te' ? 'సేవ్ చేయండి' : 'Save'}
              </button>
            </div>
          </form>

          {timeline.length === 0 ? (
            <div className="cd-card p-8 text-center text-sm text-[#55645c]">
              {lang === 'te'
                ? 'ఇప్పటివరకు ఎలాంటి పొలం పరిశీలనలు నమోదు కాలేదు.'
                : 'No timeline observations recorded yet.'}
            </div>
          ) : (
            <div className="space-y-3">
              {timeline.map((ev) => (
                <div key={ev.id} className="cd-card p-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${ev.event_type === 'analysis' ? 'bg-[#14532d]' : 'bg-amber-500'}`} />
                    <div>
                      <div className="text-sm font-semibold text-[#1b2420]">
                        {lang === 'te' ? ev.title_te : ev.title_en || ev.title_te}
                      </div>
                      {(ev.crop_name_te || ev.details_te) && (
                        <div className="text-xs text-[#55645c] mt-0.5">
                          {lang === 'te' ? ev.crop_name_te : ev.crop_name_en || ev.crop_name_te}
                          {ev.details_te ? ` — ${ev.details_te}` : ''}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] text-[#55645c] shrink-0">
                    {new Date(ev.created_at).toLocaleDateString('te-IN')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
