# CROP DOCTOR — రైతు పంట వైద్యుడు (Hackathon Prototype)

**CROP DOCTOR** is a Telugu-first, AI-powered agriculture web application built for farmers in **Andhra Pradesh**. It supports Telugu, English, and Tenglish voice commands with agriculture-aware speech auto-correction, full-image crop disease screening, verified A–J treatment & prevention guidance, live AP weather risk alerts, Crop Health Timeline, reminders, report comparison, and expert consultation.

## Key Features Implemented

1. **Telugu-First Dashboard** with instant `తెలుగు / EN` toggle, prominent "పంటను పరీక్షించండి" button, large pulsing microphone CTA, camera & upload shortcuts, recent reports, prevention tips, and AP district weather card.
2. **Full-Image Crop Disease Detection**:
   - Live camera capture (`getUserMedia` rear-camera preference) + image upload + 1-click sample leaf illustrations for hackathon demos.
   - Scans the **entire uploaded image** (not just a small crop) with toggleable affected-region overlay boxes and color/lesion ratios.
   - Honest confidence/uncertainty meter — **never claims a disease is confirmed from a photo alone**.
   - Complete **A–J Structured Telugu & English Report** (Disease Name, Symptoms, Causes, Immediate Actions, Cultural/Biological/Chemical Treatment, Verified Medicines guidance without invented dosages, Usage Instructions, Precautions, Preventing Spread, Future Prevention).
   - **రైతు స్నేహితుడు** (simple farmer-friendly bullets) and look-alike comparisons.
3. **Intelligent Voice Assistant + Smart Speech-to-Text Auto-Correction**:
   - Browser audio quality pipeline: `noiseSuppression`, `echoCancellation`, `autoGainControl`, live Web Audio level meter, silence detection, Stop/Cancel/Retry.
   - Supports Telugu (`te-IN`), English (`en-IN`), and Tenglish mixed input.
   - Custom AP agriculture dictionary & contextual correction engine preserving **Original Transcription** alongside **Auto-Corrected Sentence**, correction diff badges, recognized crop/symptoms/plant-part, and **confirmation chips for ambiguous words** instead of silently rewriting meaning.
   - Multi-turn conversation remembering crop, age, duration, and affected plant count.
   - Voice playback (`speechSynthesis`) with Play, Pause/Resume, Stop, Replay, speed toggle, and Telugu/English switch.
4. **Location & Weather Integration**:
   - GPS geolocation with consent + manual selector for 24 Andhra Pradesh districts.
   - Live **Open-Meteo** weather & 5-day forecast + weather-based preventive crop risk alerts (gracefully falls back to clearly labeled sample weather if offline).
5. **History, Timeline, Reminders & Expert Help**:
   - SQLite persistent storage (`backend/data/crop_doctor.db`) for **నా పంటల చరిత్ర** (search, view, delete, side-by-side **Compare Mode**).
   - **నా పంట ఆరోగ్య చరిత్ర (Crop Health Timeline)** with farmer observations.
   - **పంట సంరక్షణ రిమైండర్లు** (create/complete/delete).
   - **నిపుణుడిని సంప్రదించండి** form + AP Kisan Call Centre (`1800-180-1551`) & RSK/RBK guidance.

## Architecture & Replaceable Service Adapters

```
crop-doctor/
├── backend/                  # Python + FastAPI + SQLite
│   ├── .env.example          # API keys & provider config (never exposed to browser)
│   ├── requirements.txt
│   └── app/
│       ├── config.py
│       ├── db.py             # SQLite persistence + clearly labeled demo seeds
│       ├── main.py           # REST API routes
│       ├── adapters/
│       │   ├── base.py       # Replaceable interfaces
│       │   ├── gemini_adapter.py  # Live Google Gemini free-tier adapter
│       │   ├── demo_adapter.py    # Clearly labeled Demonstration Mode + Pillow full-image scan
│       │   └── weather_adapter.py # Live Open-Meteo free weather adapter
│       ├── data/
│       │   ├── ap_districts.py
│       │   ├── agri_dictionary.py # Telugu/English/Tenglish crop & symptom dictionary
│       │   └── knowledge_base.py  # ANGRAU/ICAR/CIB&RC-aligned A-J library
│       └── services/
│           └── speech_corrector.py # Auto-correction + ambiguity detection
└── frontend/                 # React + Vite + TypeScript + Tailwind CSS v4
    └── src/
        ├── App.tsx
        ├── components/       # ReportView, VoicePlayer, Toast
        ├── pages/            # HomeDashboard, AnalyzeCrop, VoiceAssistant, CropHistory, CareAndExpert
        └── lib/              # api.ts, sampleImages.ts
```

## Free-Tier APIs & Quotas

| Service | Cost / Tier | API Key Required? | Notes & Limits |
| :--- | :--- | :--- | :--- |
| **Google Gemini API** (`gemini-2.5-flash`) | Free tier via [Google AI Studio](https://aistudio.google.com/apikey) | Yes (`backend/.env` → `GEMINI_API_KEY`) | Rate limits (RPM/RPD) apply per Google account; falls back clearly to Demo Mode if omitted or exhausted. |
| **Open-Meteo** | Free non-commercial | No | Public weather forecast endpoint (`api.open-meteo.com`). |
| **Web Speech API** (STT & TTS) | Built into browser (free) | No | Best in Google Chrome / Edge / Android Chrome for `te-IN`. |
| **SQLite** | Local embedded file (free) | No | Persisted in `backend/data/crop_doctor.db`. |

> **Demo Mode Honesty**: When `GEMINI_API_KEY` is not set, the backend runs in **clearly labeled Demonstration Mode** (`is_demo: true`). It performs genuine full-frame Pillow pixel/region scanning combined with our curated ANGRAU/ICAR reference library and never claims to be live neural AI.

## Safety & Accuracy Principles

- Never claims a crop disease is 100% confirmed from a photograph alone.
- Never invents chemical pesticide dosages — directs farmers to verify **CIB&RC approved product labels** and consult their local **Rythu Seva Kendra (RSK/RBK) Agricultural Officer**.
- Secret API keys live strictly in `backend/.env`.

## Running Locally

### 1. Start the Backend (FastAPI)
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
*(Optional: copy `.env.example` to `.env` and add your free `GEMINI_API_KEY` to switch from Demo Mode to live Gemini Vision & Advisor.)*

### 2. Start the Frontend (React + Vite)
```powershell
cd frontend
cmd /c "npm run dev"
```
Open **http://localhost:5173** in Google Chrome for the best Telugu voice recognition and playback experience.

## Hackathon 10-Step Demo Flow

1. Open **CROP DOCTOR** (loads in Telugu with live Guntur weather & risk alert).
2. Switch to **వాయిస్ (Voice AI)**, tap the mic (or a sample phrase like `నా వారి ఆకుల మీద గోదుమ రంగు మచ్చలు ఉన్నాయి`).
3. Watch **Original Transcription** preserved alongside **Auto-Corrected Sentence** (`వారి → వరి`, `గోదుమ → గోధుమ`).
4. Try the ambiguous phrase (`నా బరి పంటకు ఏ మందు వేయాలి`) — observe confirmation chips asking the farmer instead of silently guessing!
5. Continue the multi-turn conversation (advisor remembers crop, age, duration).
6. Switch to **పరీక్ష (Check Crop)**, capture a photo or pick a sample leaf illustration, and tap **పంటను ఇప్పుడే విశ్లేషించండి**.
7. Explore the toggleable **affected-region overlay boxes**, **రైతు స్నేహితుడు** summary, **Severity Indicator**, and complete **A–J sections**.
8. Tap **వినండి (Play)** to hear the answer read aloud in Telugu or English.
9. Save a **Reminder** or **Add Observation** to the **Crop Health Timeline**.
10. Open **చరిత్ర (History)** to search reports and compare two analyses side by side.
