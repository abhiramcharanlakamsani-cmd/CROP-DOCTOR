export type Lang = 'te' | 'en'

export type NavTab =
  | 'dashboard'
  | 'analyze'
  | 'voice'
  | 'upload'
  | 'history'
  | 'weather'
  | 'prevention'
  | 'reminders'
  | 'expert'
  | 'settings'

export interface HealthStatus {
  status: string
  provider: 'gemini' | 'unconfigured'
  ai_configured: boolean
  is_demo: boolean
  model: string
}

export interface District {
  id: string
  name_te: string
  name_en: string
  lat: number
  lon: number
  crops: string[]
}

export interface CropOption {
  id: string
  name_te: string
  name_en: string
}

export interface RiskAlert {
  level: 'low' | 'moderate' | 'high'
  title_te: string
  title_en: string
  body_te: string
  body_en: string
  crop_hint: string
}

export interface WeatherForecastDay {
  date: string
  temp_max: number | null
  temp_min: number | null
  rain_prob: number | null
  rain_mm: number | null
  condition_te: string
  condition_en: string
}

export type WeatherStatus = 'idle' | 'locating' | 'loading' | 'success' | 'no_location' | 'error'

export interface WeatherData {
  source: string
  is_live: boolean
  fetched_at?: string | null
  latitude?: number
  longitude?: number
  district_te: string
  district_en: string
  current: {
    temp_c: number | null
    humidity: number | null
    wind_kmh: number | null
    rain_mm: number | null
    rain_prob: number | null
    condition_te: string
    condition_en: string
  }
  forecast: WeatherForecastDay[]
  risk_alerts: RiskAlert[]
  advisory_te: string
  advisory_en: string
}

export interface AffectedRegion {
  x_pct: number
  y_pct: number
  w_pct: number
  h_pct: number
  intensity: number
  label_te: string
  label_en: string
}

export interface DiseaseSections {
  A_disease_name: string
  B_symptoms: string
  C_causes: string
  D_immediate_actions: string
  E_treatment_methods: string
  F_medicines: string
  G_usage_instructions: string
  H_precautions: string
  I_prevent_spread: string
  J_future_prevention: string
}

export interface DiseaseReport {
  id: string
  created_at?: string
  is_demo: boolean
  provider: string
  demo_notice_te?: string
  demo_notice_en?: string
  disease_id: string
  crop_id: string
  crop_name_te: string
  crop_name_en: string
  plant_part: string
  disease_name_te: string
  disease_name_en: string
  scientific_name?: string
  confidence: number
  uncertainty_note_te: string
  uncertainty_note_en: string
  severity: 'low' | 'moderate' | 'high'
  severity_explanation_te: string
  severity_explanation_en: string
  visual_findings_te: string[]
  visual_findings_en: string[]
  image_metrics?: {
    green_pct: number
    yellow_pct: number
    brown_pct: number
    dark_pct: number
    white_pct: number
  }
  affected_area_pct: number
  affected_regions: AffectedRegion[]
  sections_te: DiseaseSections
  sections_en: DiseaseSections
  similar_diseases_te: string[]
  similar_diseases_en: string[]
  farmer_friendly_te: string[]
  farmer_friendly_en: string[]
  followup_questions_te: string[]
  followup_questions_en: string[]
  image_data_url?: string
  farmer_notes?: string
  district?: string
  weather_snapshot?: WeatherData['current']
  note_correction?: SpeechCorrection | null
}

export interface CorrectionItem {
  from: string
  to: string
  category: string
  confidence: string
}

export interface AmbiguousItem {
  original: string
  suggested: string
  question_te: string
  question_en: string
  options_te: string[]
}

export interface SpeechCorrection {
  original_text: string
  corrected_text: string
  was_modified: boolean
  script_mix: string
  corrections: CorrectionItem[]
  ambiguous_items: AmbiguousItem[]
  needs_confirmation: boolean
  detected_crop: { id: string; name_te: string; name_en: string } | null
  detected_symptoms: { id: string; te: string; en: string }[]
  detected_plant_part: { id: string; te: string; en: string } | null
  detected_duration: string | null
  intent: string
}

export interface ChatResponse {
  conversation_id: string
  is_demo: boolean
  ai_configured: boolean
  ai_error?: string
  provider: string
  speech_analysis: SpeechCorrection
  reply_te: string
  reply_en: string
  followup_question_te: string
  followup_question_en: string
  quick_replies_te: string[]
  quick_replies_en: string[]
  updated_context: Record<string, any>
}

export interface ReminderItem {
  id: string
  report_id?: string | null
  title_te: string
  title_en?: string
  due_date: string
  notes_te?: string
  completed: boolean
  created_at: string
}

export interface TimelineEvent {
  id: string
  crop_name_te: string
  crop_name_en?: string
  event_type: 'analysis' | 'observation'
  title_te: string
  title_en?: string
  details_te?: string
  severity?: 'low' | 'moderate' | 'high'
  report_id?: string | null
  created_at: string
}

export interface PreventionTip {
  id: string
  title_te: string
  title_en: string
  body_te: string
  body_en: string
  category: string
}

export interface ExpertRequestItem {
  id: string
  report_id?: string | null
  farmer_name: string
  phone: string
  district: string
  crop_name?: string
  urgency: string
  question: string
  status: string
  created_at: string
}
