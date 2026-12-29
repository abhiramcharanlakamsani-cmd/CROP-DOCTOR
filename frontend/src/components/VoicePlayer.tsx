import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Pause, Play, RotateCcw, Square, Volume2 } from 'lucide-react'
import type { Lang } from '../types'

interface Props {
  textTe: string
  textEn: string
  defaultLang: Lang
  compact?: boolean
  autoPlay?: boolean
}

// Broadcast helper so starting one player stops any previously playing audio
export function stopAllVoicePlayback() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cd-stop-audio'))
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }
}

export const VoicePlayer: React.FC<Props> = ({
  textTe,
  textEn,
  defaultLang,
  compact = false,
  autoPlay = false,
}) => {
  const [playLang, setPlayLang] = useState<Lang>(defaultLang)
  const [status, setStatus] = useState<'idle' | 'loading' | 'speaking' | 'paused'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const blobUrlsRef = useRef<Partial<Record<Lang, string>>>({})
  const autoPlayedRef = useRef(false)

  useEffect(() => {
    setPlayLang(defaultLang)
  }, [defaultLang])

  const stopSelf = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    setStatus('idle')
  }, [])

  useEffect(() => {
    const onGlobalStop = () => stopSelf()
    window.addEventListener('cd-stop-audio', onGlobalStop)
    return () => {
      window.removeEventListener('cd-stop-audio', onGlobalStop)
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
      Object.values(blobUrlsRef.current).forEach((u) => {
        if (u) URL.revokeObjectURL(u)
      })
    }
  }, [stopSelf])

  const fallbackSpeechSynthesis = useCallback((targetLang: Lang, content: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setStatus('idle')
      setErrorMsg(
        targetLang === 'te' ? 'వాయిస్ ప్లేబ్యాక్ అందుబాటులో లేదు.' : 'Voice playback unavailable.'
      )
      return
    }
    const voices = window.speechSynthesis.getVoices()
    const preferred =
      targetLang === 'te'
        ? voices.find((v) => v.lang.toLowerCase().startsWith('te'))
        : voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
          voices.find((v) => v.lang.toLowerCase().startsWith('en'))
    if (targetLang === 'te' && !preferred) {
      setStatus('idle')
      setErrorMsg('తెలుగు వాయిస్ సేవ తాత్కాలికంగా అందుబాటులో లేదు. మళ్ళీ "వినండి" నొక్కండి.')
      return
    }
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(content)
    if (preferred) utter.voice = preferred
    utter.lang = targetLang === 'te' ? 'te-IN' : 'en-IN'
    utter.rate = 0.94
    utter.onstart = () => setStatus('speaking')
    utter.onend = () => setStatus('idle')
    utter.onerror = () => setStatus('idle')
    window.speechSynthesis.speak(utter)
  }, [])

  const speakText = useCallback(
    async (targetLang: Lang) => {
      const raw = (targetLang === 'te' ? textTe : textEn) || textTe || textEn
      const content = raw.replace(/[#*_`❓•]+/g, ' ').replace(/\s+/g, ' ').trim()
      if (!content) return

      // Stop any other player before starting this one
      stopAllVoicePlayback()
      setErrorMsg('')
      setStatus('loading')

      try {
        let url = blobUrlsRef.current[targetLang]
        if (!url) {
          const resp = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: content, lang: targetLang }),
          })
          if (!resp.ok) throw new Error(`TTS HTTP ${resp.status}`)
          const blob = await resp.blob()
          if (blob.size < 100) throw new Error('Empty TTS audio')
          url = URL.createObjectURL(blob)
          blobUrlsRef.current[targetLang] = url
        }

        const audio = new Audio(url)
        audioRef.current = audio
        audio.onplay = () => setStatus('speaking')
        audio.onended = () => setStatus('idle')
        audio.onerror = () => {
          setStatus('idle')
          fallbackSpeechSynthesis(targetLang, content)
        }
        await audio.play()
      } catch {
        // Fallback to browser TTS if neural TTS endpoint fails or browser blocks autoplay
        fallbackSpeechSynthesis(targetLang, content)
      }
    },
    [textTe, textEn, fallbackSpeechSynthesis]
  )

  useEffect(() => {
    if (autoPlay && !autoPlayedRef.current && (textTe || textEn)) {
      autoPlayedRef.current = true
      speakText(defaultLang)
    }
  }, [autoPlay, defaultLang, textTe, textEn, speakText])

  const handlePauseResume = () => {
    const audio = audioRef.current
    if (audio && audio.src) {
      if (status === 'speaking') {
        audio.pause()
        setStatus('paused')
      } else if (status === 'paused') {
        audio.play().catch(() => setStatus('idle'))
        setStatus('speaking')
      }
      return
    }
    if ('speechSynthesis' in window) {
      if (status === 'speaking') {
        window.speechSynthesis.pause()
        setStatus('paused')
      } else if (status === 'paused') {
        window.speechSynthesis.resume()
        setStatus('speaking')
      }
    }
  }

  const handleStop = () => {
    stopSelf()
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  }

  return (
    <div className={`rounded-xl bg-[#eef3ef] ${compact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[#14532d]">
          {status === 'loading' ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
          ) : (
            <Volume2 className="h-4 w-4 shrink-0" />
          )}
          <span className="text-xs font-semibold">
            {status === 'loading'
              ? (playLang === 'te' ? 'వాయిస్ సిద్ధమవుతోంది...' : 'Preparing audio...')
              : status === 'speaking'
              ? (playLang === 'te' ? 'చదువుతోంది...' : 'Speaking...')
              : (playLang === 'te' ? 'వాయిస్‌లో వినండి' : 'Listen')}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-lg bg-white p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => {
                setPlayLang('te')
                speakText('te')
              }}
              className={`rounded-md px-2 py-0.5 transition ${playLang === 'te' ? 'bg-[#14532d] text-white' : 'text-[#55645c]'}`}
            >
              తెలుగు
            </button>
            <button
              type="button"
              onClick={() => {
                setPlayLang('en')
                speakText('en')
              }}
              className={`rounded-md px-2 py-0.5 transition ${playLang === 'en' ? 'bg-[#14532d] text-white' : 'text-[#55645c]'}`}
            >
              EN
            </button>
          </div>

          {status === 'idle' ? (
            <button
              type="button"
              onClick={() => speakText(playLang)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#14532d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#104224] transition"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {playLang === 'te' ? 'వినండి' : 'Play'}
            </button>
          ) : status === 'loading' ? (
            <button
              type="button"
              onClick={handleStop}
              className="rounded-lg bg-white p-1.5 text-red-700 hover:bg-red-50"
              title="Stop"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handlePauseResume}
                className="inline-flex items-center gap-1 rounded-lg bg-[#14532d] px-2.5 py-1.5 text-xs font-semibold text-white"
              >
                {status === 'speaking' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                {status === 'speaking' ? (playLang === 'te' ? 'ఆపు' : 'Pause') : (playLang === 'te' ? 'కొనసాగించు' : 'Resume')}
              </button>
              <button
                type="button"
                onClick={() => speakText(playLang)}
                title={playLang === 'te' ? 'మళ్ళీ వినండి' : 'Replay'}
                className="rounded-lg bg-white p-1.5 text-[#14532d] hover:bg-emerald-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleStop}
                title={playLang === 'te' ? 'పూర్తిగా ఆపండి' : 'Stop'}
                className="rounded-lg bg-white p-1.5 text-red-700 hover:bg-red-50"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            </>
          )}
        </div>
      </div>

      {errorMsg && <p className="mt-1 text-[11px] text-amber-800">{errorMsg}</p>}
    </div>
  )
}
