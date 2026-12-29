import React from 'react'
import {
  AlertTriangle,
  CloudOff,
  CloudRain,
  Droplets,
  Loader2,
  MapPin,
  RefreshCw,
  Thermometer,
  Wind,
} from 'lucide-react'
import type { District, Lang, WeatherData, WeatherStatus } from '../types'

interface Props {
  lang: Lang
  weather: WeatherData | null
  weatherStatus: WeatherStatus
  weatherError: string
  districts: District[]
  selectedDistrict: string
  onSelectDistrict: (id: string) => void
  onRequestLocation: () => void
  onRetryWeather: () => void
}

export const WeatherLocation: React.FC<Props> = ({
  lang,
  weather,
  weatherStatus,
  weatherError,
  districts,
  selectedDistrict,
  onSelectDistrict,
  onRequestLocation,
  onRetryWeather,
}) => {
  const isBusy = weatherStatus === 'locating' || weatherStatus === 'loading'
  const hasLiveWeather = weatherStatus === 'success' && weather?.is_live

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1b2420]">
            {lang === 'te' ? 'వాతావరణం & ప్రాంతం' : 'Weather & Location'}
          </h1>
          <p className="text-sm text-[#55645c] mt-0.5">
            {hasLiveWeather
              ? (lang === 'te'
                  ? `${weather.district_te} • లైవ్ వాతావరణం (${weather.source === 'met-norway-live' ? 'MET Norway' : 'Open-Meteo'})`
                  : `${weather.district_en} • Live (${weather.source === 'met-norway-live' ? 'MET Norway' : 'Open-Meteo'})`)
              : (lang === 'te'
                  ? 'మీ ప్రాంతాన్ని ఎంచుకుని నిజమైన వాతావరణ వివరాలు పొందండి.'
                  : 'Allow location access or select a district to fetch live weather.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedDistrict}
            onChange={(e) => onSelectDistrict(e.target.value)}
            className="rounded-xl bg-white px-3.5 py-2.5 text-sm font-medium text-[#1b2420] shadow-sm"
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
          <button
            type="button"
            onClick={onRequestLocation}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532d] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#104224] disabled:opacity-60 transition"
          >
            {weatherStatus === 'locating' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <MapPin className="h-3.5 w-3.5" />
            )}
            {weatherStatus === 'locating'
              ? (lang === 'te' ? 'గుర్తిస్తోంది...' : 'Locating...')
              : (lang === 'te' ? 'నా లొకేషన్' : 'Use Location')}
          </button>
        </div>
      </div>

      {/* Subtle Loading State */}
      {isBusy && (
        <div className="cd-card p-8 flex items-center justify-center gap-3 text-sm font-medium text-[#14532d]">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>
            {weatherStatus === 'locating'
              ? (lang === 'te' ? 'మీ ప్రాంతాన్ని గుర్తిస్తోంది...' : 'Finding your location...')
              : (lang === 'te' ? 'లైవ్ వాతావరణ సమాచారం పొందుతోంది...' : 'Fetching live weather data...')}
          </span>
        </div>
      )}

      {/* Clean Empty State — Location Unavailable / Not Selected */}
      {!isBusy && (weatherStatus === 'idle' || weatherStatus === 'no_location') && (
        <div className="cd-card p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#eef3ef] text-[#14532d]">
            <MapPin className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-[#1b2420]">
            {lang === 'te'
              ? 'దయచేసి మీ ప్రాంతాన్ని ఎంచుకోండి'
              : 'Please select a location'}
          </h2>
          <p className="text-sm text-[#55645c] max-w-md mx-auto leading-relaxed">
            {lang === 'te'
              ? 'వాతావరణ వివరాలు చూపించడానికి లొకేషన్ అనుమతి ఇవ్వండి లేదా పై జాబితా నుండి మీ జిల్లాను ఎంచుకోండి.'
              : 'Grant browser location permission or choose your district from the menu above to load live Open-Meteo weather.'}
          </p>
        </div>
      )}

      {/* Clean Error State — API Temporarily Unavailable */}
      {!isBusy && weatherStatus === 'error' && (
        <div className="cd-card p-10 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <CloudOff className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-[#1b2420]">
            {lang === 'te'
              ? 'వాతావరణ సమాచారం ప్రస్తుతం తాత్కాలికంగా అందుబాటులో లేదు'
              : 'Weather information is temporarily unavailable'}
          </h2>
          {weatherError && (
            <p className="text-xs text-[#55645c] max-w-md mx-auto">{weatherError}</p>
          )}
          <div className="pt-1">
            <button
              type="button"
              onClick={onRetryWeather}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef3ef] px-4 py-2 text-xs font-semibold text-[#14532d] hover:bg-[#e1eae3] transition"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {lang === 'te' ? 'మళ్ళీ ప్రయత్నించండి' : 'Retry'}
            </button>
          </div>
        </div>
      )}

      {/* Actual Live Weather Data ONLY */}
      {hasLiveWeather && (
        <>
          <div className="cd-card p-6 grid grid-cols-2 sm:grid-cols-4 gap-5">
            {weather.current.temp_c !== null && (
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#55645c] mb-1">
                  <Thermometer className="h-4 w-4 text-[#1d6f42]" />
                  {lang === 'te' ? 'ఉష్ణోగ్రత' : 'Temperature'}
                </div>
                <div className="text-2xl font-bold text-[#1b2420]">{weather.current.temp_c}°C</div>
                <div className="text-xs text-[#55645c] mt-0.5">
                  {lang === 'te' ? weather.current.condition_te : weather.current.condition_en}
                </div>
              </div>
            )}

            {weather.current.humidity !== null && (
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#55645c] mb-1">
                  <Droplets className="h-4 w-4 text-[#1d6f42]" />
                  {lang === 'te' ? 'గాలిలో తేమ' : 'Humidity'}
                </div>
                <div className="text-2xl font-bold text-[#1b2420]">{weather.current.humidity}%</div>
              </div>
            )}

            {weather.current.rain_prob !== null && (
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#55645c] mb-1">
                  <CloudRain className="h-4 w-4 text-[#1d6f42]" />
                  {lang === 'te' ? 'వర్షం అవకాశం' : 'Rain Probability'}
                </div>
                <div className="text-2xl font-bold text-[#1b2420]">{weather.current.rain_prob}%</div>
              </div>
            )}

            {weather.current.wind_kmh !== null && (
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#55645c] mb-1">
                  <Wind className="h-4 w-4 text-[#1d6f42]" />
                  {lang === 'te' ? 'గాలి వేగం' : 'Wind Speed'}
                </div>
                <div className="text-2xl font-bold text-[#1b2420]">{weather.current.wind_kmh} km/h</div>
              </div>
            )}
          </div>

          {weather.forecast.length > 0 && (
            <div className="cd-card p-6 space-y-4">
              <h2 className="text-base font-bold text-[#1b2420]">
                {lang === 'te' ? '5 రోజుల వాతావరణ అంచనా' : '5-Day Forecast'}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {weather.forecast.map((day) => (
                  <div key={day.date} className="rounded-xl bg-[#f7f8f6] p-3.5 text-center space-y-1">
                    <div className="text-xs font-semibold text-[#55645c]">{day.date.slice(5)}</div>
                    <div className="text-base font-bold text-[#1b2420]">
                      {day.temp_max !== null ? `${Math.round(day.temp_max)}°` : '—'}
                      {' / '}
                      {day.temp_min !== null ? `${Math.round(day.temp_min)}°` : '—'}
                    </div>
                    {day.rain_prob !== null && (
                      <div className="text-xs text-[#1d6f42] font-medium">{day.rain_prob}%</div>
                    )}
                    {(day.condition_te || day.condition_en) && (
                      <div className="text-[11px] text-[#55645c] truncate">
                        {lang === 'te' ? day.condition_te : day.condition_en}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {weather.risk_alerts.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold text-[#1b2420]">
                {lang === 'te' ? 'వాతావరణ ఆధారిత పంట సూచనలు' : 'Weather-Based Crop Advisories'}
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {weather.risk_alerts.map((a, i) => (
                  <div
                    key={i}
                    className={`rounded-2xl p-5 flex items-start gap-3 ${
                      a.level === 'high'
                        ? 'bg-red-50 text-red-950'
                        : a.level === 'moderate'
                        ? 'bg-amber-50 text-amber-950'
                        : 'cd-card text-[#1b2420]'
                    }`}
                  >
                    <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-bold">{lang === 'te' ? a.title_te : a.title_en}</div>
                      <p className="text-xs leading-relaxed mt-1 opacity-90">{lang === 'te' ? a.body_te : a.body_en}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
