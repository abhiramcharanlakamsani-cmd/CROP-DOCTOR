import React from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  CloudOff,
  CloudSun,
  History,
  Leaf,
  Loader2,
  MapPin,
  Mic,
  Upload,
} from 'lucide-react'
import type { DiseaseReport, Lang, NavTab, TimelineEvent, WeatherData, WeatherStatus } from '../types'

interface Props {
  lang: Lang
  farmerName: string
  weather: WeatherData | null
  weatherStatus: WeatherStatus
  reports: DiseaseReport[]
  timeline: TimelineEvent[]
  onNavigate: (tab: NavTab) => void
  onOpenReport: (report: DiseaseReport) => void
  onRequestLocation: () => void
}

export const HomeDashboard: React.FC<Props> = ({
  lang,
  farmerName,
  weather,
  weatherStatus,
  reports,
  timeline,
  onNavigate,
  onOpenReport,
  onRequestLocation,
}) => {
  const recentReports = reports.slice(0, 3)
  const recentActivity = timeline.slice(0, 4)
  const hasLiveWeather = weatherStatus === 'success' && weather?.is_live
  const primaryAlert = hasLiveWeather ? weather.risk_alerts?.[0] : null

  return (
    <div className="space-y-8">
      {/* Welcome & Primary Actions */}
      <section className="cd-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1b2420]">
            {lang === 'te'
              ? `నమస్కారం${farmerName ? `, ${farmerName}` : ' రైతు మిత్రమా'}`
              : `Welcome${farmerName ? `, ${farmerName}` : ''}`}
          </h1>
          <p className="text-sm sm:text-base text-[#55645c] leading-relaxed">
            {lang === 'te'
              ? 'మీ పంట ఫోటోను అప్‌లోడ్ చేయండి లేదా తెలుగులో మాట్లాడి విశ్లేషణ పొందండి.'
              : 'Upload a crop photograph or speak in Telugu to analyze your crop.'}
          </p>
          <div className="pt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('analyze')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#14532d] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#104224] transition"
            >
              <Leaf className="h-4 w-4" />
              {lang === 'te' ? 'పంటను పరీక్షించండి' : 'Check Your Crop'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('voice')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#eef3ef] px-5 py-3 text-sm font-semibold text-[#14532d] hover:bg-[#e1eae3] transition"
            >
              <Mic className="h-4 w-4" />
              {lang === 'te' ? 'వాయిస్‌లో అడగండి' : 'Ask by Voice'}
            </button>
          </div>
        </div>

        {/* Quick Analysis Access */}
        <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 md:w-64 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('analyze')}
            className="flex items-center gap-3 rounded-xl bg-[#f7f8f6] px-4 py-3 text-left hover:bg-[#eef3ef] transition"
          >
            <Camera className="h-5 w-5 text-[#1d6f42] shrink-0" />
            <span className="text-sm font-medium text-[#1b2420]">
              {lang === 'te' ? 'కెమెరాతో ఫోటో తీయండి' : 'Capture Photo'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="flex items-center gap-3 rounded-xl bg-[#f7f8f6] px-4 py-3 text-left hover:bg-[#eef3ef] transition"
          >
            <Upload className="h-5 w-5 text-[#1d6f42] shrink-0" />
            <span className="text-sm font-medium text-[#1b2420]">
              {lang === 'te' ? 'గ్యాలరీ నుండి అప్‌లోడ్' : 'Upload Crop Image'}
            </span>
          </button>
        </div>
      </section>

      {/* Current Weather & Crop Care Alert */}
      <section className="grid gap-5 lg:grid-cols-2">
        <div className="cd-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CloudSun className="h-5 w-5 text-[#1d6f42]" />
              <h2 className="text-base font-bold text-[#1b2420]">
                {lang === 'te' ? 'ప్రస్తుత వాతావరణం' : 'Current Weather'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('weather')}
              className="text-xs font-semibold text-[#1d6f42] hover:underline"
            >
              {lang === 'te' ? 'వివరాలు' : 'Details'}
            </button>
          </div>

          {weatherStatus === 'locating' || weatherStatus === 'loading' ? (
            <div className="flex items-center gap-2 text-sm text-[#55645c]">
              <Loader2 className="h-4 w-4 animate-spin text-[#1d6f42]" />
              <span>
                {weatherStatus === 'locating'
                  ? (lang === 'te' ? 'మీ ప్రాంతాన్ని గుర్తిస్తోంది...' : 'Finding your location...')
                  : (lang === 'te' ? 'వాతావరణ వివరాలు పొందుతోంది...' : 'Fetching live weather...')}
              </span>
            </div>
          ) : hasLiveWeather ? (
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                {weather.current.temp_c !== null && (
                  <div className="text-3xl font-bold text-[#1b2420]">
                    {weather.current.temp_c}°C
                  </div>
                )}
                <div className="text-sm text-[#55645c] mt-0.5">
                  {lang === 'te' ? `${weather.district_te} • ${weather.current.condition_te}` : `${weather.district_en} • ${weather.current.condition_en}`}
                </div>
              </div>
              <div className="flex gap-5 text-sm">
                {weather.current.humidity !== null && (
                  <div>
                    <div className="text-xs text-[#55645c]">{lang === 'te' ? 'తేమ' : 'Humidity'}</div>
                    <div className="font-semibold text-[#1b2420]">{weather.current.humidity}%</div>
                  </div>
                )}
                {weather.current.rain_prob !== null && (
                  <div>
                    <div className="text-xs text-[#55645c]">{lang === 'te' ? 'వర్షం' : 'Rain'}</div>
                    <div className="font-semibold text-[#1b2420]">{weather.current.rain_prob}%</div>
                  </div>
                )}
                {weather.current.wind_kmh !== null && (
                  <div>
                    <div className="text-xs text-[#55645c]">{lang === 'te' ? 'గాలి' : 'Wind'}</div>
                    <div className="font-semibold text-[#1b2420]">{weather.current.wind_kmh} km/h</div>
                  </div>
                )}
              </div>
            </div>
          ) : weatherStatus === 'error' ? (
            <div className="flex items-center gap-2 text-sm text-[#55645c]">
              <CloudOff className="h-4 w-4 text-amber-600 shrink-0" />
              <span>
                {lang === 'te'
                  ? 'వాతావరణ సమాచారం తాత్కాలికంగా అందుబాటులో లేదు.'
                  : 'Weather information is temporarily unavailable.'}
              </span>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-sm text-[#55645c]">
                {lang === 'te'
                  ? 'వాతావరణ వివరాలు చూడటానికి మీ ప్రాంతాన్ని ఎంచుకోండి.'
                  : 'Select your location to load live weather.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onRequestLocation}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#eef3ef] px-3 py-1.5 text-xs font-semibold text-[#14532d] hover:bg-[#e1eae3] transition"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {lang === 'te' ? 'నా లొకేషన్' : 'Use Location'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('weather')}
                  className="rounded-lg bg-[#f7f8f6] px-3 py-1.5 text-xs font-semibold text-[#1b2420] hover:bg-[#eef3ef] transition"
                >
                  {lang === 'te' ? 'జిల్లా ఎంచుకోండి' : 'Choose District'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="cd-card p-5 sm:p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className={`h-5 w-5 ${primaryAlert?.level === 'high' ? 'text-red-600' : primaryAlert?.level === 'moderate' ? 'text-amber-600' : 'text-[#1d6f42]'}`} />
              <h2 className="text-base font-bold text-[#1b2420]">
                {lang === 'te' ? 'ముఖ్యమైన పంట హెచ్చరికలు' : 'Crop Care Alerts'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reminders')}
              className="text-xs font-semibold text-[#1d6f42] hover:underline"
            >
              {lang === 'te' ? 'రిమైండర్లు' : 'Reminders'}
            </button>
          </div>

          {primaryAlert ? (
            <div>
              <div className="text-sm font-semibold text-[#1b2420]">
                {lang === 'te' ? primaryAlert.title_te : primaryAlert.title_en}
              </div>
              <p className="text-sm text-[#55645c] mt-1 leading-relaxed">
                {lang === 'te' ? primaryAlert.body_te : primaryAlert.body_en}
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#55645c]">
              {lang === 'te'
                ? 'ప్రస్తుతం హెచ్చరికలు ఏవీ లేవు. మీ ప్రాంతాన్ని ఎంచుకున్న తర్వాత వాతావరణ ఆధారిత సూచనలు కనిపిస్తాయి.'
                : 'No alerts yet. Weather-based advisories appear once live weather loads for your location.'}
            </p>
          )}
        </div>
      </section>

      {/* Recent Crop Reports */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1b2420]">
            {lang === 'te' ? 'ఇటీవలి పంట నివేదికలు' : 'Recent Crop Analysis Reports'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d6f42] hover:underline"
          >
            {lang === 'te' ? 'చరిత్ర' : 'History'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentReports.length === 0 ? (
          <div className="cd-card p-8 text-center space-y-2">
            <p className="text-sm font-medium text-[#1b2420]">
              {lang === 'te' ? 'ఇప్పటివరకు ఎలాంటి పంట నివేదికలు లేవు.' : 'No crop analysis reports yet.'}
            </p>
            <p className="text-xs text-[#55645c]">
              {lang === 'te'
                ? 'పంట ఫోటోను అప్‌లోడ్ చేసి విశ్లేషణ పూర్తి చేస్తే మీ నివేదికలు ఇక్కడ కనిపిస్తాయి.'
                : 'Upload and analyze a crop photograph to save your first report here.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {recentReports.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onOpenReport(r)}
                className="cd-card p-5 text-left hover:shadow-md transition flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1d6f42]">
                      {lang === 'te' ? r.crop_name_te : r.crop_name_en}
                    </span>
                    <span className="text-[#55645c]">
                      {r.created_at ? new Date(r.created_at).toLocaleDateString('te-IN') : ''}
                    </span>
                  </div>
                  <div className="text-[15px] font-bold text-[#1b2420] leading-snug">
                    {lang === 'te' ? r.disease_name_te : r.disease_name_en}
                  </div>
                </div>
                <span
                  className={`self-start rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    r.severity === 'high'
                      ? 'bg-red-50 text-red-700'
                      : r.severity === 'moderate'
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-[#eef3ef] text-[#14532d]'
                  }`}
                >
                  {r.severity === 'high'
                    ? (lang === 'te' ? 'ఎక్కువ తీవ్రత' : 'High')
                    : r.severity === 'moderate'
                    ? (lang === 'te' ? 'మధ్యస్థం' : 'Moderate')
                    : (lang === 'te' ? 'తక్కువ' : 'Low')}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Previous Farmer Activity */}
      <section className="cd-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-4.5 w-4.5 text-[#1d6f42]" />
            <h2 className="text-base font-bold text-[#1b2420]">
              {lang === 'te' ? 'ఇటీవలి పొలం కార్యకలాపాలు' : 'Recent Farmer Activity'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-[#1d6f42] hover:underline"
          >
            {lang === 'te' ? 'టైమ్‌లైన్' : 'Timeline'}
          </button>
        </div>
        {recentActivity.length === 0 ? (
          <p className="text-sm text-[#55645c]">
            {lang === 'te'
              ? 'ఇప్పటివరకు ఎలాంటి కార్యకలాపాలు నమోదు కాలేదు.'
              : 'No farmer activity recorded yet.'}
          </p>
        ) : (
          <div className="space-y-3">
            {recentActivity.map((ev) => (
              <div key={ev.id} className="flex items-start justify-between gap-4 rounded-xl bg-[#f7f8f6] px-4 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#1b2420] truncate">
                    {lang === 'te' ? ev.title_te : ev.title_en || ev.title_te}
                  </div>
                  {(ev.crop_name_te || ev.details_te) && (
                    <div className="text-xs text-[#55645c] mt-0.5">
                      {lang === 'te' ? ev.crop_name_te : ev.crop_name_en || ev.crop_name_te}
                      {ev.details_te ? ` — ${ev.details_te}` : ''}
                    </div>
                  )}
                </div>
                <span className="text-[11px] text-[#55645c] shrink-0">
                  {new Date(ev.created_at).toLocaleDateString('te-IN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
