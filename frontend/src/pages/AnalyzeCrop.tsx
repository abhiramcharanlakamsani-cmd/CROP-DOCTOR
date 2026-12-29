import React, { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Camera,
  ImagePlus,
  Loader2,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react'
import { api } from '../lib/api'
import type { CropOption, DiseaseReport, Lang } from '../types'
import { ReportView } from '../components/ReportView'

interface Props {
  lang: Lang
  crops: CropOption[]
  selectedDistrict: string
  focusUpload?: boolean
  onReportCreated: (report: DiseaseReport) => void
  onSaveReminder: (report: DiseaseReport) => void
  onAddTimeline: (report: DiseaseReport) => void
  onConsultExpert: (report: DiseaseReport) => void
  onNotify: (type: 'success' | 'error', msg: string) => void
}

const PLANT_PARTS = [
  { id: 'leaf', te: 'ఆకులు', en: 'Leaves' },
  { id: 'stem', te: 'కాండం', en: 'Stem' },
  { id: 'fruit', te: 'కాయ / పండు', en: 'Fruit' },
  { id: 'root', te: 'వేర్లు', en: 'Roots' },
  { id: 'whole', te: 'మొత్తం మొక్క', en: 'Whole Plant' },
]

export const AnalyzeCrop: React.FC<Props> = ({
  lang,
  crops,
  selectedDistrict,
  focusUpload = false,
  onReportCreated,
  onSaveReminder,
  onAddTimeline,
  onConsultExpert,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [cameraOpen, setCameraOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string>('')
  const [cropHint, setCropHint] = useState<string>('')
  const [cropAge, setCropAge] = useState<string>('')
  const [plantPart, setPlantPart] = useState<string>('')
  const [symptoms, setSymptoms] = useState<string>('')
  const [previousTreatment, setPreviousTreatment] = useState<string>('')
  const [notes, setNotes] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [report, setReport] = useState<DiseaseReport | null>(null)
  const [error, setError] = useState<string>('')

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setCameraOpen(false)
  }

  useEffect(() => () => stopCamera(), [])

  const openCamera = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        audio: false,
      })
      streamRef.current = stream
      setCameraOpen(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play().catch(() => {})
        }
      }, 60)
    } catch {
      setError(
        lang === 'te'
          ? 'కెమెరా అనుమతి లభించలేదు. గ్యాలరీ నుండి ఫోటో అప్‌లోడ్ చేయండి.'
          : 'Camera permission unavailable. Please upload a photograph instead.'
      )
    }
  }

  const captureFrame = () => {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        setSelectedFile(new File([blob], `crop_${Date.now()}.jpg`, { type: 'image/jpeg' }))
        setPreviewUrl(dataUrl)
        setReport(null)
        stopCamera()
      },
      'image/jpeg',
      0.9
    )
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError(lang === 'te' ? 'దయచేసి చెల్లుబాటు అయ్యే ఫోటో ఫైల్ ఎంచుకోండి.' : 'Please select a valid image file.')
      return
    }
    setError('')
    setSelectedFile(file)
    setReport(null)
    const reader = new FileReader()
    reader.onload = () => setPreviewUrl(String(reader.result))
    reader.readAsDataURL(file)
  }

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError(lang === 'te' ? 'ముందుగా పంట ఫోటోను అప్‌లోడ్ చేయండి.' : 'Please upload a crop photograph first.')
      return
    }
    setError('')
    setLoading(true)
    setProgress(25)
    const timer = window.setInterval(() => setProgress((p) => (p < 85 ? p + 20 : p)), 600)
    try {
      const fd = new FormData()
      fd.append('image', selectedFile)
      fd.append('plant_part', plantPart)
      fd.append('crop_hint', cropHint)
      fd.append('crop_age', cropAge)
      fd.append('symptoms', symptoms)
      fd.append('previous_treatment', previousTreatment)
      fd.append('farmer_notes', notes)
      fd.append('district', selectedDistrict)
      fd.append('language', lang)
      const res = await api.analyzeImage(fd)
      setProgress(100)
      setReport(res)
      onReportCreated(res)
      onNotify('success', lang === 'te' ? 'విశ్లేషణ పూర్తయింది.' : 'Analysis complete.')
    } catch (err: any) {
      setError(
        err.message ||
          (lang === 'te'
            ? 'AI విశ్లేషణ సేవ ప్రస్తుతం అందుబాటులో లేదు.'
            : 'AI analysis service is currently unavailable.')
      )
    } finally {
      clearInterval(timer)
      setLoading(false)
    }
  }

  const resetAll = () => {
    setReport(null)
    setSelectedFile(null)
    setPreviewUrl('')
    setCropHint('')
    setCropAge('')
    setPlantPart('')
    setSymptoms('')
    setPreviousTreatment('')
    setNotes('')
    setError('')
    setProgress(0)
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1b2420]">
            {focusUpload
              ? (lang === 'te' ? 'పంట ఫోటో అప్‌లోడ్' : 'Upload Crop Image')
              : (lang === 'te' ? 'పంట వ్యాధి గుర్తింపు' : 'AI Crop Disease Detection')}
          </h1>
          <p className="text-sm text-[#55645c] mt-0.5">
            {lang === 'te'
              ? 'పంట ఫోటోను అప్‌లోడ్ చేసి, అవసరమైన వివరాలను నమోదు చేసి విశ్లేషించండి.'
              : 'Upload a crop photograph and enter any crop details to run analysis.'}
          </p>
        </div>
        {report && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef3ef] px-4 py-2 text-xs font-semibold text-[#14532d] hover:bg-[#e1eae3] transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {lang === 'te' ? 'కొత్త పరీక్ష' : 'New Analysis'}
          </button>
        )}
      </div>

      {!report && (
        <div className="space-y-6">
          <div className="cd-card p-6 space-y-6">
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />

            {/* Camera Viewfinder */}
            {cameraOpen && (
              <div className="relative overflow-hidden rounded-2xl bg-black">
                <video ref={videoRef} playsInline muted className="w-full max-h-[380px] object-cover" />
                <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={captureFrame}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#14532d] shadow-md"
                  >
                    <Camera className="h-4 w-4" />
                    {lang === 'te' ? 'ఫోటో తీయండి' : 'Capture'}
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="rounded-xl bg-white/85 p-2.5 text-[#1b2420]"
                    aria-label="Close camera"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Empty Image Upload Area */}
            {!cameraOpen && !previewUrl && (
              <div className="grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-[#f7f8f6] px-6 py-10 text-center hover:bg-[#eef3ef] transition"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#14532d] text-white">
                    <Upload className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-semibold text-[#1b2420]">
                    {lang === 'te' ? 'ఫోటో అప్‌లోడ్ చేయండి' : 'Upload Photograph'}
                  </span>
                  <span className="text-xs text-[#55645c]">JPG, PNG, WEBP</span>
                </button>

                <button
                  type="button"
                  onClick={openCamera}
                  className="flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-[#f7f8f6] px-6 py-10 text-center hover:bg-[#eef3ef] transition"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1d6f42] text-white">
                    <Camera className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-semibold text-[#1b2420]">
                    {lang === 'te' ? 'కెమెరాతో ఫోటో తీయండి' : 'Capture with Camera'}
                  </span>
                  <span className="text-xs text-[#55645c]">
                    {lang === 'te' ? 'పగటి వెలుతురులో స్పష్టంగా తీయండి' : 'Capture in clear daylight'}
                  </span>
                </button>
              </div>
            )}

            {/* Preview */}
            {previewUrl && !cameraOpen && (
              <div className="relative overflow-hidden rounded-2xl bg-[#f7f8f6]">
                <img src={previewUrl} alt="Selected crop" className="mx-auto max-h-[340px] w-auto object-contain" />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null)
                    setPreviewUrl('')
                  }}
                  className="absolute top-3 right-3 rounded-lg bg-black/65 p-2 text-white hover:bg-black/80"
                  aria-label="Remove photo"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Clean Empty Editable Farmer Inputs */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#55645c] mb-1.5">
                  {lang === 'te' ? 'పంట పేరు' : 'Crop Name'}
                </label>
                <select
                  value={cropHint}
                  onChange={(e) => setCropHint(e.target.value)}
                  className="w-full rounded-xl bg-[#f7f8f6] px-3.5 py-2.5 text-sm text-[#1b2420]"
                >
                  <option value="">{lang === 'te' ? 'పంటను ఎంచుకోండి...' : 'Select crop...'}</option>
                  {crops.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'te' ? `${c.name_te} (${c.name_en})` : c.name_en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#55645c] mb-1.5">
                  {lang === 'te' ? 'పంట వయస్సు (రోజుల్లో)' : 'Crop Age (in days)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={cropAge}
                  onChange={(e) => setCropAge(e.target.value)}
                  className="w-full rounded-xl bg-[#f7f8f6] px-3.5 py-2.5 text-sm text-[#1b2420]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55645c] mb-1.5">
                {lang === 'te' ? 'పంట భాగం' : 'Plant Part'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PLANT_PARTS.map((pp) => (
                  <button
                    key={pp.id}
                    type="button"
                    onClick={() => setPlantPart((cur) => (cur === pp.id ? '' : pp.id))}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      plantPart === pp.id
                        ? 'bg-[#14532d] text-white'
                        : 'bg-[#f7f8f6] text-[#1b2420] hover:bg-[#eef3ef]'
                    }`}
                  >
                    {lang === 'te' ? pp.te : pp.en}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#55645c] mb-1.5">
                {lang === 'te' ? 'కనిపిస్తున్న లక్షణాలు' : 'Observed Symptoms'}
              </label>
              <textarea
                rows={2}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                className="w-full rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#55645c] mb-1.5">
                  {lang === 'te' ? 'గతంలో చేసిన చికిత్స / వాడిన మందులు' : 'Previous Treatment Details'}
                </label>
                <input
                  type="text"
                  value={previousTreatment}
                  onChange={(e) => setPreviousTreatment(e.target.value)}
                  className="w-full rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#55645c] mb-1.5">
                  {lang === 'te' ? 'అదనపు వివరాలు' : 'Additional Details'}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {loading ? (
              <div className="rounded-xl bg-[#eef3ef] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#14532d]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {lang === 'te' ? 'ఫోటోను విశ్లేషిస్తోంది...' : 'Analyzing photograph...'}
                </div>
                <div className="h-1.5 w-full rounded-full bg-white overflow-hidden">
                  <div className="h-full bg-[#1d6f42] transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={!selectedFile}
                className="w-full rounded-xl bg-[#14532d] px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#104224] disabled:opacity-45 disabled:cursor-not-allowed transition"
              >
                {lang === 'te' ? 'పంటను విశ్లేషించండి' : 'Analyze Crop Image'}
              </button>
            )}
          </div>

          {/* Empty Results Section */}
          <div className="cd-card p-8 text-center space-y-2">
            <ImagePlus className="h-6 w-6 mx-auto text-[#1d6f42] opacity-70" />
            <h2 className="text-sm font-bold text-[#1b2420]">
              {lang === 'te' ? 'విశ్లేషణ ఫలితాలు' : 'Analysis Results'}
            </h2>
            <p className="text-xs text-[#55645c]">
              {lang === 'te'
                ? 'ఫోటోను అప్‌లోడ్ చేసి విశ్లేషణ ప్రారంభించిన తర్వాత ఫలితాలు ఇక్కడ కనిపిస్తాయి.'
                : 'Upload a crop photograph and run analysis to view results here.'}
            </p>
          </div>
        </div>
      )}

      {report && (
        <ReportView
          report={report}
          lang={lang}
          onSaveReminder={onSaveReminder}
          onAddTimeline={onAddTimeline}
          onConsultExpert={onConsultExpert}
        />
      )}
    </div>
  )
}
