import React, { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Info,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { api } from '../lib/api'
import type { Lang, SpeechCorrection } from '../types'
import { VoicePlayer, stopAllVoicePlayback } from '../components/VoicePlayer'

interface Props {
  lang: Lang
  selectedDistrict: string
  onNotify: (type: 'success' | 'error', msg: string) => void
}

interface ChatBubble {
  id: string
  role: 'user' | 'assistant'
  textTe: string
  textEn: string
  autoPlay?: boolean
  quickRepliesTe?: string[]
  quickRepliesEn?: string[]
}

type VoiceState = 'idle' | 'listening' | 'processing' | 'responding'

declare global {
  interface Window {
    SpeechRecognition?: any
    webkitSpeechRecognition?: any
  }
}

export const VoiceAssistant: React.FC<Props> = ({ lang, selectedDistrict, onNotify }) => {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [recognitionLang, setRecognitionLang] = useState<'te-IN' | 'en-IN'>(lang === 'en' ? 'en-IN' : 'te-IN')
  const [autoSpeak, setAutoSpeak] = useState(true)
  const [draftText, setDraftText] = useState('')
  const [interimText, setInterimText] = useState('')
  const [recordSeconds, setRecordSeconds] = useState(0)
  const [micError, setMicError] = useState('')
  const [aiNotice, setAiNotice] = useState('')

  const [conversationId, setConversationId] = useState<string | null>(null)
  const [latestCorrection, setLatestCorrection] = useState<SpeechCorrection | null>(null)
  const [messages, setMessages] = useState<ChatBubble[]>([])

  // Refs eliminate stale closures & double-submits between silence detector and Send button
  const recognitionRef = useRef<any>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const rafRef = useRef<number | null>(null)
  const timerRef = useRef<number | null>(null)
  const silenceSinceRef = useRef<number | null>(null)
  const silenceTriggeredRef = useRef(false)
  const finalBufferRef = useRef<string>('')
  const interimBufferRef = useRef<string>('')
  const isSubmittingRef = useRef(false)
  const conversationIdRef = useRef<string | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    conversationIdRef.current = conversationId
  }, [conversationId])

  useEffect(() => {
    setRecognitionLang(lang === 'en' ? 'en-IN' : 'te-IN')
  }, [lang])

  useEffect(() => {
    return () => {
      cleanupAudio()
      stopAllVoicePlayback()
    }
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const cleanupAudio = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null
        recognitionRef.current.onerror = null
        recognitionRef.current.onend = null
        recognitionRef.current.stop()
      } catch {
        // ignore
      }
      recognitionRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
  }

  const sendMessage = async (textToSend: string, confirmedText?: string) => {
    const trimmed = textToSend.trim()
    if (!trimmed || isSubmittingRef.current) return
    isSubmittingRef.current = true
    setVoiceState('processing')
    setMicError('')
    setAiNotice('')

    try {
      const res = await api.chat({
        message: trimmed,
        conversation_id: conversationIdRef.current,
        language: lang,
        district: selectedDistrict,
        confirmed_text: confirmedText,
      })
      conversationIdRef.current = res.conversation_id
      setConversationId(res.conversation_id)
      setLatestCorrection(res.speech_analysis)
      setVoiceState('responding')

      const nextBubbles: ChatBubble[] = [
        {
          id: `u-${Date.now()}`,
          role: 'user',
          textTe: res.speech_analysis.corrected_text,
          textEn: res.speech_analysis.corrected_text,
        },
      ]

      if (res.reply_te || res.reply_en) {
        nextBubbles.push({
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          textTe: res.reply_te || res.reply_en,
          textEn: res.reply_en || res.reply_te,
          autoPlay: autoSpeak,
          quickRepliesTe: res.quick_replies_te,
          quickRepliesEn: res.quick_replies_en,
        })
      }

      if (res.ai_error) {
        setAiNotice(res.ai_error)
      }

      setMessages((prev) => [...prev, ...nextBubbles])
      setDraftText('')
      finalBufferRef.current = ''
      interimBufferRef.current = ''
      setTimeout(() => setVoiceState('idle'), 300)
    } catch (err: any) {
      setVoiceState('idle')
      onNotify('error', err.message || (lang === 'te' ? 'ప్రాసెస్ చేయడంలో సమస్య.' : 'Request failed.'))
    } finally {
      isSubmittingRef.current = false
    }
  }

  const stopAndProcess = async () => {
    if (isSubmittingRef.current) return
    const captured = (finalBufferRef.current || interimBufferRef.current || draftText).trim()
    cleanupAudio()
    setInterimText('')
    if (!captured) {
      setVoiceState('idle')
      setMicError(
        lang === 'te' ? 'మాట స్పష్టంగా వినిపించలేదు. మళ్ళీ ప్రయత్నించండి.' : 'No speech detected. Please retry.'
      )
      return
    }
    setDraftText(captured)
    await sendMessage(captured)
  }

  const startListening = async () => {
    if (isSubmittingRef.current) return
    // Stop any AI audio playing so it doesn't feed back into the mic
    stopAllVoicePlayback()
    setMicError('')
    setAiNotice('')
    finalBufferRef.current = ''
    interimBufferRef.current = ''
    silenceTriggeredRef.current = false
    setDraftText('')
    setInterimText('')
    setRecordSeconds(0)
    silenceSinceRef.current = null

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          noiseSuppression: true,
          echoCancellation: true,
          autoGainControl: true,
        },
      })
      streamRef.current = stream

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
      if (AudioCtx) {
        const ctx = new AudioCtx()
        audioCtxRef.current = ctx
        const source = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 512
        source.connect(analyser)
        const data = new Uint8Array(analyser.frequencyBinCount)

        const monitor = () => {
          if (silenceTriggeredRef.current || isSubmittingRef.current) return
          analyser.getByteFrequencyData(data)
          const avg = data.reduce((a, b) => a + b, 0) / data.length
          if (finalBufferRef.current.trim().length > 2) {
            if (avg < 5) {
              if (!silenceSinceRef.current) silenceSinceRef.current = Date.now()
              else if (Date.now() - silenceSinceRef.current > 3500) {
                silenceTriggeredRef.current = true
                stopAndProcess()
                return
              }
            } else {
              silenceSinceRef.current = null
            }
          }
          rafRef.current = requestAnimationFrame(monitor)
        }
        rafRef.current = requestAnimationFrame(monitor)
      }

      timerRef.current = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000)

      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!SpeechRec) {
        cleanupAudio()
        setVoiceState('idle')
        setMicError(
          lang === 'te'
            ? 'ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు అందుబాటులో లేదు.'
            : 'Speech recognition is unavailable in this browser.'
        )
        return
      }

      const rec = new SpeechRec()
      rec.lang = recognitionLang
      rec.continuous = true
      rec.interimResults = true

      rec.onresult = (event: any) => {
        let interim = ''
        let finalChunk = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const t = event.results[i][0].transcript
          if (event.results[i].isFinal) finalChunk += t + ' '
          else interim += t
        }
        if (finalChunk) {
          finalBufferRef.current = (finalBufferRef.current + ' ' + finalChunk).trim()
          setDraftText(finalBufferRef.current)
        }
        interimBufferRef.current = interim
        setInterimText(interim)
      }

      rec.onerror = (ev: any) => {
        if (ev.error === 'not-allowed') {
          setMicError(
            lang === 'te'
              ? 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది.'
              : 'Microphone permission denied.'
          )
          cancelListening()
        }
      }

      rec.onend = () => {
        if (recognitionRef.current === rec) recognitionRef.current = null
      }

      recognitionRef.current = rec
      rec.start()
      setVoiceState('listening')
    } catch {
      cleanupAudio()
      setVoiceState('idle')
      setMicError(
        lang === 'te'
          ? 'మైక్రోఫోన్ అందుబాటులో లేదు. అనుమతి ఇచ్చి మళ్ళీ ప్రయత్నించండి.'
          : 'Could not access microphone. Please grant permission and retry.'
      )
    }
  }

  const cancelListening = () => {
    silenceTriggeredRef.current = true
    cleanupAudio()
    setVoiceState('idle')
    setInterimText('')
    interimBufferRef.current = ''
    setRecordSeconds(0)
  }

  const handleConfirmAmbiguous = (orig: string, chosen: string) => {
    if (!latestCorrection) return
    sendMessage(latestCorrection.original_text, latestCorrection.corrected_text.replace(orig, chosen))
  }

  const statusText = {
    idle: lang === 'te' ? 'మాట్లాడటానికి మైక్రోఫోన్ నొక్కండి' : 'Tap the microphone to speak',
    listening: lang === 'te' ? `వింటోంది... ${recordSeconds}సె` : `Listening... ${recordSeconds}s`,
    processing: lang === 'te' ? 'సరిచేసి సమాధానం సిద్ధం చేస్తోంది...' : 'Processing speech...',
    responding: lang === 'te' ? 'సమాధానం వినిపిస్తోంది' : 'Responding',
  }[voiceState]

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#1b2420]">
            {lang === 'te' ? 'వాయిస్ సహాయకుడు' : 'Voice Assistant'}
          </h1>
          <p className="text-sm text-[#55645c] mt-0.5">
            {lang === 'te'
              ? 'మైక్రోఫోన్ నొక్కి తెలుగు, English లేదా Tenglish లో మాట్లాడండి — AI మళ్ళీ వాయిస్‌లోనే సమాధానం చెబుతుంది.'
              : 'Speak in Telugu, English, or Tenglish — the AI replies back aloud in Telugu or English.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !autoSpeak
              setAutoSpeak(next)
              if (!next) stopAllVoicePlayback()
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold shadow-sm transition ${
              autoSpeak ? 'bg-[#eef3ef] text-[#14532d]' : 'bg-white text-[#55645c]'
            }`}
          >
            {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {lang === 'te'
              ? (autoSpeak ? 'ఆటో వాయిస్: ON' : 'ఆటో వాయిస్: OFF')
              : (autoSpeak ? 'Auto Voice: ON' : 'Auto Voice: OFF')}
          </button>

          <div className="inline-flex rounded-xl bg-white p-1 shadow-sm text-xs font-semibold">
            <button
              type="button"
              onClick={() => setRecognitionLang('te-IN')}
              className={`rounded-lg px-3 py-1.5 transition ${recognitionLang === 'te-IN' ? 'bg-[#14532d] text-white' : 'text-[#55645c]'}`}
            >
              తెలుగు
            </button>
            <button
              type="button"
              onClick={() => setRecognitionLang('en-IN')}
              className={`rounded-lg px-3 py-1.5 transition ${recognitionLang === 'en-IN' ? 'bg-[#14532d] text-white' : 'text-[#55645c]'}`}
            >
              English
            </button>
          </div>
        </div>
      </div>

      {/* Focused Minimal Microphone Card */}
      <div className="cd-card p-8 flex flex-col items-center text-center gap-4">
        <button
          type="button"
          onClick={voiceState === 'listening' ? stopAndProcess : startListening}
          disabled={voiceState === 'processing'}
          className={`relative flex h-24 w-24 items-center justify-center rounded-full shadow-md transition ${
            voiceState === 'listening'
              ? 'mic-active-ring bg-red-600 text-white'
              : voiceState === 'processing'
              ? 'bg-[#eef3ef] text-[#14532d]'
              : 'bg-[#14532d] text-white hover:bg-[#104224]'
          }`}
          aria-label={lang === 'te' ? 'మైక్రోఫోన్' : 'Microphone'}
        >
          {voiceState === 'processing' ? (
            <Loader2 className="h-9 w-9 animate-spin" />
          ) : voiceState === 'listening' ? (
            <Square className="h-8 w-8 fill-current" />
          ) : (
            <Mic className="h-10 w-10" />
          )}
        </button>

        <div className="text-sm font-semibold text-[#1b2420]">{statusText}</div>

        {voiceState === 'listening' && (
          <div className="space-y-3 w-full max-w-md">
            {(draftText || interimText) && (
              <p className="rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]">
                {draftText} <span className="text-[#1d6f42]">{interimText}</span>
              </p>
            )}
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={stopAndProcess}
                className="rounded-xl bg-[#14532d] px-4 py-2 text-xs font-semibold text-white"
              >
                {lang === 'te' ? 'ఆపి పంపండి' : 'Stop & Send'}
              </button>
              <button
                type="button"
                onClick={cancelListening}
                className="inline-flex items-center gap-1 rounded-xl bg-[#f7f8f6] px-3 py-2 text-xs font-semibold text-[#55645c]"
              >
                <X className="h-3.5 w-3.5" />
                {lang === 'te' ? 'రద్దు' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelListening()
                  setTimeout(() => startListening(), 120)
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#f7f8f6] px-3 py-2 text-xs font-semibold text-[#55645c]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {lang === 'te' ? 'మళ్ళీ' : 'Retry'}
              </button>
            </div>
          </div>
        )}

        {micError && (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 px-3.5 py-2 text-xs text-red-800">
            <MicOff className="h-4 w-4 shrink-0" />
            <span>{micError}</span>
          </div>
        )}

        {/* Empty Manual Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (voiceState === 'listening') {
              stopAndProcess()
            } else {
              sendMessage(draftText)
            }
          }}
          className="w-full max-w-xl flex items-center gap-2 pt-2"
        >
          <input
            type="text"
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={lang === 'te' ? 'ఇక్కడ రాయండి...' : 'Type here...'}
            className="flex-1 rounded-xl bg-[#f7f8f6] px-4 py-2.5 text-sm text-[#1b2420]"
          />
          <button
            type="submit"
            disabled={!draftText.trim() || voiceState === 'processing'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14532d] text-white disabled:opacity-40"
            aria-label="Send"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>

      {aiNotice && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <span>{aiNotice}</span>
        </div>
      )}

      {/* Transcription & Auto-Correction (shown ONLY after actual farmer input) */}
      {latestCorrection && (
        <div className="cd-card p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="text-xs font-semibold text-[#55645c] mb-1">
                {lang === 'te' ? 'అసలు మాట' : 'Original Transcription'}
              </div>
              <p className="rounded-xl bg-[#f7f8f6] px-3.5 py-2.5 text-sm text-[#1b2420]">
                {latestCorrection.original_text}
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#1d6f42] mb-1">
                {lang === 'te' ? 'సవరించిన వాక్యం' : 'Auto-Corrected Sentence'}
              </div>
              <p className="rounded-xl bg-[#eef3ef] px-3.5 py-2.5 text-sm font-semibold text-[#14532d]">
                {latestCorrection.corrected_text}
              </p>
            </div>
          </div>

          {latestCorrection.corrections.length > 0 && (
            <div className="flex flex-wrap gap-1.5 text-xs">
              {latestCorrection.corrections.map((c, i) => (
                <span key={i} className="rounded-lg bg-[#f7f8f6] px-2.5 py-1 text-[#1b2420]">
                  <span className="line-through text-[#55645c]">{c.from}</span> →{' '}
                  <span className="font-semibold text-[#14532d]">{c.to}</span>
                </span>
              ))}
            </div>
          )}

          {latestCorrection.ambiguous_items.length > 0 && (
            <div className="rounded-xl bg-amber-50 p-3.5 space-y-2">
              {latestCorrection.ambiguous_items.map((amb, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex items-start gap-2 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>{lang === 'te' ? amb.question_te : amb.question_en}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pl-6">
                    {amb.options_te.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleConfirmAmbiguous(amb.original, opt)}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#1b2420] shadow-sm hover:bg-amber-100"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Real Conversation History */}
      {messages.length > 0 && (
        <div className="cd-card p-5 space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2.5 ${
                  msg.role === 'user' ? 'bg-[#14532d] text-white' : 'bg-[#f7f8f6] text-[#1b2420]'
                }`}
              >
                <div className="whitespace-pre-line">{lang === 'te' ? msg.textTe : msg.textEn}</div>
                {msg.role === 'assistant' && (
                  <>
                    <VoicePlayer
                      textTe={msg.textTe}
                      textEn={msg.textEn}
                      defaultLang={lang}
                      compact
                      autoPlay={msg.autoPlay}
                    />
                    {(lang === 'te' ? msg.quickRepliesTe : msg.quickRepliesEn)?.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {(lang === 'te' ? msg.quickRepliesTe : msg.quickRepliesEn)!.map((qr) => (
                          <button
                            key={qr}
                            type="button"
                            onClick={() => sendMessage(qr)}
                            className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-[#14532d] hover:bg-[#eef3ef]"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
      )}
    </div>
  )
}
