import type {
  ChatResponse,
  CropOption,
  DiseaseReport,
  District,
  ExpertRequestItem,
  HealthStatus,
  PreventionTip,
  ReminderItem,
  SpeechCorrection,
  TimelineEvent,
  WeatherData,
} from '../types'

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(url, init)
  if (!resp.ok) {
    let message = `HTTP ${resp.status}`
    try {
      const data = await resp.json()
      message = data.detail || data.message || message
    } catch {
      // keep default
    }
    throw new Error(message)
  }
  return resp.json() as Promise<T>
}

export const api = {
  health: () => fetchJson<HealthStatus>('/api/health'),
  districts: () => fetchJson<{ districts: District[] }>('/api/districts'),
  crops: () => fetchJson<{ crops: CropOption[] }>('/api/crops'),
  tips: () => fetchJson<{ tips: PreventionTip[] }>('/api/tips'),

  weather: (params: { lat?: number; lon?: number; district?: string; crop?: string }) => {
    const q = new URLSearchParams()
    if (params.lat != null) q.set('lat', String(params.lat))
    if (params.lon != null) q.set('lon', String(params.lon))
    if (params.district) q.set('district', params.district)
    if (params.crop) q.set('crop', params.crop)
    return fetchJson<WeatherData>(`/api/weather?${q.toString()}`)
  },

  correctSpeech: (text: string, language_hint = 'auto') =>
    fetchJson<SpeechCorrection>('/api/speech/correct', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language_hint }),
    }),

  analyzeImage: async (formData: FormData) =>
    fetchJson<DiseaseReport>('/api/analyze', {
      method: 'POST',
      body: formData,
    }),

  chat: (payload: {
    message: string
    conversation_id?: string | null
    language: string
    district: string
    confirmed_text?: string
  }) =>
    fetchJson<ChatResponse>('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  reports: (search = '') =>
    fetchJson<{ reports: DiseaseReport[] }>(`/api/reports?search=${encodeURIComponent(search)}`),

  deleteReport: (id: string) =>
    fetchJson<{ deleted: boolean }>(`/api/reports/${id}`, { method: 'DELETE' }),

  timeline: () => fetchJson<{ events: TimelineEvent[] }>('/api/timeline'),
  addTimelineEvent: (payload: {
    crop_name_te: string
    crop_name_en?: string
    title_te: string
    details_te?: string
    severity?: string
    report_id?: string | null
  }) =>
    fetchJson<{ id: string }>('/api/timeline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  reminders: () => fetchJson<{ reminders: ReminderItem[] }>('/api/reminders'),
  addReminder: (payload: {
    report_id?: string | null
    title_te: string
    title_en?: string
    due_date: string
    notes_te?: string
  }) =>
    fetchJson<ReminderItem>('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  toggleReminder: (id: string, completed: boolean) =>
    fetchJson<{ id: string; completed: boolean }>(`/api/reminders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed }),
    }),
  deleteReminder: (id: string) =>
    fetchJson<{ deleted: boolean }>(`/api/reminders/${id}`, { method: 'DELETE' }),

  submitExpert: (payload: {
    report_id?: string | null
    farmer_name: string
    phone: string
    district: string
    crop_name?: string
    urgency: string
    question: string
  }) =>
    fetchJson<{ id: string; status: string; message_te: string; message_en: string }>('/api/expert-consult', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  listExpertRequests: () => fetchJson<{ requests: ExpertRequestItem[] }>('/api/expert-consult'),
}
