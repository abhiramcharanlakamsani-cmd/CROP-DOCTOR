import React, { useCallback, useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { api } from './lib/api'
import type {
  CropOption,
  DiseaseReport,
  District,
  ExpertRequestItem,
  HealthStatus,
  Lang,
  NavTab,
  PreventionTip,
  ReminderItem,
  TimelineEvent,
  WeatherData,
  WeatherStatus,
} from './types'
import { Sidebar } from './components/Sidebar'
import { Toast } from './components/Toast'
import { ReportView } from './components/ReportView'
import { HomeDashboard } from './pages/HomeDashboard'
import { AnalyzeCrop } from './pages/AnalyzeCrop'
import { VoiceAssistant } from './pages/VoiceAssistant'
import { CropHistory } from './pages/CropHistory'
import { WeatherLocation } from './pages/WeatherLocation'
import { DiseasePrevention } from './pages/DiseasePrevention'
import { RemindersPage } from './pages/RemindersPage'
import { ExpertConsultPage } from './pages/ExpertConsultPage'
import { SettingsPage } from './pages/SettingsPage'

export function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('cd_lang')
      return saved === 'en' ? 'en' : 'te'
    } catch {
      return 'te'
    }
  })
  const [farmerName, setFarmerName] = useState<string>(() => {
    try {
      return localStorage.getItem('cd_farmer_name') || ''
    } catch {
      return ''
    }
  })
  const [tab, setTab] = useState<NavTab>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const [health, setHealth] = useState<HealthStatus | null>(null)
  const [districts, setDistricts] = useState<District[]>([])
  const [selectedDistrict, setSelectedDistrict] = useState<string>('')
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [weatherStatus, setWeatherStatus] = useState<WeatherStatus>('idle')
  const [weatherError, setWeatherError] = useState<string>('')
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const geoAttemptedRef = React.useRef(false)
  const [crops, setCrops] = useState<CropOption[]>([])
  const [tips, setTips] = useState<PreventionTip[]>([])
  const [reports, setReports] = useState<DiseaseReport[]>([])
  const [timeline, setTimeline] = useState<TimelineEvent[]>([])
  const [reminders, setReminders] = useState<ReminderItem[]>([])
  const [expertRequests, setExpertRequests] = useState<ExpertRequestItem[]>([])

  const [modalReport, setModalReport] = useState<DiseaseReport | null>(null)
  const [expertPrefill, setExpertPrefill] = useState<{ crop: string; question: string; reportId: string | null }>({
    crop: '',
    question: '',
    reportId: null,
  })
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message })
  }, [])

  const updateLang = (next: Lang) => {
    setLang(next)
    try {
      localStorage.setItem('cd_lang', next)
    } catch {
      // ignore
    }
  }

  const updateFarmerName = (name: string) => {
    setFarmerName(name)
    try {
      localStorage.setItem('cd_farmer_name', name)
    } catch {
      // ignore
    }
  }

  const refreshRecords = useCallback(async () => {
    try {
      const [repRes, timeRes, remRes, expRes] = await Promise.all([
        api.reports(),
        api.timeline(),
        api.reminders(),
        api.listExpertRequests(),
      ])
      setReports(repRes.reports)
      setTimeline(timeRes.events)
      setReminders(remRes.reminders)
      setExpertRequests(expRes.requests)
    } catch {
      // ignore offline startup
    }
  }, [])

  useEffect(() => {
    api.health().then(setHealth).catch(() => {})
    api.districts().then((d) => setDistricts(d.districts)).catch(() => {})
    api.crops().then((d) => setCrops(d.crops)).catch(() => {})
    api.tips().then((d) => setTips(d.tips)).catch(() => {})
    refreshRecords()
  }, [refreshRecords])

  const fetchLiveWeather = useCallback(
    async (opts: { lat?: number; lon?: number; district?: string }) => {
      if ((opts.lat == null || opts.lon == null) && !opts.district) {
        setWeather(null)
        setWeatherStatus('no_location')
        return
      }
      // Clear any previous values so old weather is never displayed as current
      setWeather(null)
      setWeatherError('')
      setWeatherStatus('loading')
      try {
        const data = await api.weather(opts)
        if (!data || !data.is_live) {
          throw new Error(
            lang === 'te'
              ? 'వాతావరణ సమాచారం ప్రస్తుతం తాత్కాలికంగా అందుబాటులో లేదు.'
              : 'Weather information is temporarily unavailable.'
          )
        }
        setWeather(data)
        setWeatherStatus('success')
      } catch (err: any) {
        setWeather(null)
        setWeatherStatus('error')
        setWeatherError(err?.message || '')
      }
    },
    [lang]
  )

  useEffect(() => {
    if (coords) {
      fetchLiveWeather({ lat: coords.lat, lon: coords.lon, district: selectedDistrict || undefined })
    } else if (selectedDistrict) {
      fetchLiveWeather({ district: selectedDistrict })
    } else {
      setWeather(null)
    }
  }, [selectedDistrict, coords, fetchLiveWeather])

  const handleRequestLocation = useCallback(
    (silent = false) => {
      if (!navigator.geolocation) {
        setWeather(null)
        setWeatherStatus('no_location')
        if (!silent) {
          notify('error', lang === 'te' ? 'మీ బ్రౌజర్ లొకేషన్ సపోర్ట్ చేయదు — జిల్లాను ఎంచుకోండి.' : 'Geolocation is not supported — select your district manually.')
        }
        return
      }
      setWeather(null)
      setWeatherError('')
      setWeatherStatus('locating')
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude
          const lon = pos.coords.longitude
          setCoords({ lat, lon })
          if (districts.length > 0) {
            const nearest = districts.reduce((best, cur) => {
              const db = (best.lat - lat) ** 2 + (best.lon - lon) ** 2
              const dc = (cur.lat - lat) ** 2 + (cur.lon - lon) ** 2
              return dc < db ? cur : best
            })
            setSelectedDistrict(nearest.id)
            if (!silent) {
              notify('success', lang === 'te' ? `మీ జిల్లా: ${nearest.name_te}` : `Location set to ${nearest.name_en}`)
            }
          }
        },
        () => {
          setCoords(null)
          setWeather(null)
          setWeatherStatus('no_location')
          if (!silent) {
            notify(
              'error',
              lang === 'te'
                ? 'లొకేషన్ అనుమతి లభించలేదు — దయచేసి జిల్లాను ఎంచుకోండి.'
                : 'Location permission denied — please select your district manually.'
            )
          }
        },
        { timeout: 8000 }
      )
    },
    [districts, lang, notify]
  )

  // Request browser location permission once on initial load so real local weather loads when permitted
  useEffect(() => {
    if (geoAttemptedRef.current || districts.length === 0) return
    geoAttemptedRef.current = true
    handleRequestLocation(true)
  }, [districts, handleRequestLocation])

  const handleNavigate = (next: NavTab) => {
    setTab(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSaveReminderFromReport = async (report: DiseaseReport) => {
    try {
      await api.addReminder({
        report_id: report.id,
        title_te: `${report.crop_name_te}: ${report.disease_name_te}`,
        title_en: `${report.crop_name_en}: ${report.disease_name_en}`,
        due_date: '',
        notes_te: report.sections_te?.D_immediate_actions?.slice(0, 90) || '',
      })
      refreshRecords()
      notify('success', lang === 'te' ? 'రిమైండర్ సేవ్ చేయబడింది.' : 'Reminder saved.')
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  const handleAddTimelineFromReport = async (report: DiseaseReport) => {
    try {
      await api.addTimelineEvent({
        crop_name_te: report.crop_name_te,
        crop_name_en: report.crop_name_en,
        title_te: `${report.crop_name_te} పరిశీలన నమోదు`,
        details_te: report.farmer_friendly_te?.[0] || '',
        severity: report.severity,
        report_id: report.id,
      })
      refreshRecords()
      notify('success', lang === 'te' ? 'టైమ్‌లైన్‌లో జోడించబడింది.' : 'Added to timeline.')
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  const handleConsultExpert = (report: DiseaseReport) => {
    setExpertPrefill({
      crop: lang === 'te' ? report.crop_name_te : report.crop_name_en,
      question:
        lang === 'te'
          ? `${report.crop_name_te} పంటలో "${report.disease_name_te}" అనుమానం ఉంది. దయచేసి సరైన సలహా ఇవ్వండి.`
          : `Possible "${report.disease_name_en}" on ${report.crop_name_en}. Please advise safe next steps.`,
      reportId: report.id,
    })
    setTab('expert')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const currentPageLabel: Record<NavTab, { te: string; en: string }> = {
    dashboard: { te: 'డాష్‌బోర్డ్', en: 'Dashboard' },
    analyze: { te: 'వ్యాధి గుర్తింపు', en: 'AI Disease Detection' },
    voice: { te: 'వాయిస్ సహాయకుడు', en: 'Voice Assistant' },
    upload: { te: 'ఫోటో అప్‌లోడ్', en: 'Upload Crop Image' },
    history: { te: 'నా పంటల చరిత్ర', en: 'My Crop History' },
    weather: { te: 'వాతావరణం & ప్రాంతం', en: 'Weather & Location' },
    prevention: { te: 'వ్యాధి నివారణ', en: 'Disease Prevention' },
    reminders: { te: 'సంరక్షణ రిమైండర్లు', en: 'Crop Care Reminders' },
    expert: { te: 'నిపుణుడి సలహా', en: 'Consult Expert' },
    settings: { te: 'సెట్టింగ్‌లు', en: 'Settings' },
  }

  const currentDistrictObj = districts.find((d) => d.id === selectedDistrict)
  const locationLabel = currentDistrictObj
    ? lang === 'te'
      ? currentDistrictObj.name_te
      : currentDistrictObj.name_en
    : ''

  return (
    <div className="min-h-screen bg-[#f7f8f6] text-[#1b2420]">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Fixed Collapsible Left Sidebar + Mobile Slide-out Drawer */}
      <Sidebar
        lang={lang}
        activeTab={tab}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        farmerName={farmerName}
        locationLabel={locationLabel}
        onSelect={handleNavigate}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Layout Shifted Right on Desktop */}
      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[256px]'
        }`}
      >
        {/* Minimal Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 bg-[#f7f8f6]/90 backdrop-blur px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-xl bg-white p-2 text-[#1b2420] shadow-sm"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-[#55645c] truncate">
              {lang === 'te' ? currentPageLabel[tab].te : currentPageLabel[tab].en}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {health && !health.ai_configured && (
              <span className="hidden sm:inline-block rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                {lang === 'te' ? 'AI కాన్ఫిగర్ చేయబడలేదు' : 'AI Not Configured'}
              </span>
            )}
            <div className="inline-flex rounded-xl bg-white p-0.5 shadow-sm text-xs font-semibold">
              <button
                type="button"
                onClick={() => updateLang('te')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  lang === 'te' ? 'bg-[#14532d] text-white' : 'text-[#55645c]'
                }`}
              >
                తెలుగు
              </button>
              <button
                type="button"
                onClick={() => updateLang('en')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  lang === 'en' ? 'bg-[#14532d] text-white' : 'text-[#55645c]'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 pb-12">
          {tab === 'dashboard' && (
            <HomeDashboard
              lang={lang}
              farmerName={farmerName}
              weather={weather}
              weatherStatus={weatherStatus}
              reports={reports}
              timeline={timeline}
              onNavigate={handleNavigate}
              onOpenReport={(r) => setModalReport(r)}
              onRequestLocation={() => handleRequestLocation(false)}
            />
          )}

          {(tab === 'analyze' || tab === 'upload') && (
            <AnalyzeCrop
              key={tab}
              lang={lang}
              crops={crops}
              selectedDistrict={selectedDistrict}
              focusUpload={tab === 'upload'}
              onReportCreated={() => refreshRecords()}
              onSaveReminder={handleSaveReminderFromReport}
              onAddTimeline={handleAddTimelineFromReport}
              onConsultExpert={handleConsultExpert}
              onNotify={notify}
            />
          )}

          {tab === 'voice' && (
            <VoiceAssistant
              lang={lang}
              selectedDistrict={selectedDistrict}
              onNotify={notify}
            />
          )}

          {tab === 'history' && (
            <CropHistory
              lang={lang}
              reports={reports}
              timeline={timeline}
              crops={crops}
              onRefresh={refreshRecords}
              onSaveReminder={handleSaveReminderFromReport}
              onAddTimelineFromReport={handleAddTimelineFromReport}
              onConsultExpert={handleConsultExpert}
              onNotify={notify}
            />
          )}

          {tab === 'weather' && (
            <WeatherLocation
              lang={lang}
              weather={weather}
              weatherStatus={weatherStatus}
              weatherError={weatherError}
              districts={districts}
              selectedDistrict={selectedDistrict}
              onSelectDistrict={(id) => {
                setCoords(null)
                setWeather(null)
                setWeatherError('')
                setSelectedDistrict(id)
                if (!id) setWeatherStatus('no_location')
              }}
              onRequestLocation={() => handleRequestLocation(false)}
              onRetryWeather={() => {
                if (coords) fetchLiveWeather({ lat: coords.lat, lon: coords.lon, district: selectedDistrict || undefined })
                else if (selectedDistrict) fetchLiveWeather({ district: selectedDistrict })
                else handleRequestLocation(false)
              }}
            />
          )}

          {tab === 'prevention' && (
            <DiseasePrevention lang={lang} tips={tips} />
          )}

          {tab === 'reminders' && (
            <RemindersPage
              lang={lang}
              reminders={reminders}
              onRefresh={refreshRecords}
              onNotify={notify}
            />
          )}

          {tab === 'expert' && (
            <ExpertConsultPage
              lang={lang}
              districts={districts}
              selectedDistrict={selectedDistrict}
              expertRequests={expertRequests}
              prefillCrop={expertPrefill.crop}
              prefillQuestion={expertPrefill.question}
              prefillReportId={expertPrefill.reportId}
              onRefresh={refreshRecords}
              onNotify={notify}
            />
          )}

          {tab === 'settings' && (
            <SettingsPage
              lang={lang}
              onChangeLang={updateLang}
              farmerName={farmerName}
              onChangeFarmerName={updateFarmerName}
              districts={districts}
              selectedDistrict={selectedDistrict}
              onSelectDistrict={(id) => {
                setCoords(null)
                setWeather(null)
                setWeatherError('')
                setSelectedDistrict(id)
                if (!id) setWeatherStatus('no_location')
              }}
              health={health}
            />
          )}
        </main>
      </div>

      {/* Report Detail Modal */}
      {modalReport && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-3 sm:p-6">
          <div className="mx-auto max-w-3xl rounded-2xl bg-[#f7f8f6] p-4 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-bold text-[#1b2420]">
                {lang === 'te' ? 'వ్యాధి నివేదిక' : 'Disease Report'}
              </span>
              <button
                type="button"
                onClick={() => setModalReport(null)}
                className="rounded-lg bg-white p-2 text-[#1b2420] shadow-sm"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ReportView
              report={modalReport}
              lang={lang}
              onSaveReminder={handleSaveReminderFromReport}
              onAddTimeline={handleAddTimelineFromReport}
              onConsultExpert={(r) => {
                setModalReport(null)
                handleConsultExpert(r)
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default App
