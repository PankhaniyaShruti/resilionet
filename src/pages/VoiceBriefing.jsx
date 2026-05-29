import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, Play, Pause, Volume2, RefreshCw, MapPin, RotateCcw } from 'lucide-react'
import { useParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { fetchWeather, geocodeCity, computeRiskScores, getRiskLevel, getWeatherDescription } from '../api/weatherApi'

const CORE_META = {
  mumbai:   { name: 'Mumbai',   country: 'India',    coords: { lat: 19.0760, lng: 72.8777 } },
  cairo:    { name: 'Cairo',    country: 'Egypt',    coords: { lat: 30.0444, lng: 31.2357 } },
  karachi:  { name: 'Karachi',  country: 'Pakistan', coords: { lat: 24.8607, lng: 67.0011 } },
  lagos:    { name: 'Lagos',    country: 'Nigeria',  coords: { lat: 6.5244,  lng: 3.3792  } },
  istanbul: { name: 'Istanbul', country: 'Turkey',   coords: { lat: 41.0082, lng: 28.9784 } },
}

const BARS = 28

function generateScript(cityName, country, scores, weather) {
  const level       = getRiskLevel(scores.overall)
  const weatherDesc = weather ? getWeatherDescription(weather.weathercode ?? 0) : null
  const tempStr     = weather
    ? `Current temperature is ${weather.temperature} degrees Celsius with ${weatherDesc?.toLowerCase() ?? 'variable'} conditions.`
    : ''

  const waterStatus  = scores.water  >= 75 ? 'critical water stress'          : scores.water  >= 55 ? 'elevated water risk'        : 'moderate water conditions'
  const foodStatus   = scores.food   >= 75 ? 'critical food supply disruption' : scores.food   >= 55 ? 'elevated food risk'          : 'stable food supply'
  const energyStatus = scores.energy >= 75 ? 'critical energy grid stress'     : scores.energy >= 55 ? 'elevated energy risk'        : 'stable energy infrastructure'

  return `EcoTwin AI Intelligence Briefing for ${cityName}, ${country}.

Overall resource risk is ${scores.overall} out of 100 — classified as ${level} risk.

${tempStr}

Water security: Risk score ${scores.water}. ${cityName} is experiencing ${waterStatus}. ${scores.water >= 65 ? 'Immediate water management protocols are recommended.' : 'Monitoring continues.'}

Food security: Risk score ${scores.food}. Supply chain analysis indicates ${foodStatus}. ${scores.food >= 65 ? 'Emergency food reserves and import diversification are advised.' : 'No immediate intervention required.'}

Energy infrastructure: Risk score ${scores.energy}. Grid analysis shows ${energyStatus}. ${scores.energy >= 65 ? 'Backup energy systems and demand management protocols should be activated.' : 'Standard operations maintained.'}

EcoTwin AI recommendation: ${
    level === 'critical'
      ? `Immediate resilience action is required for ${cityName}. Activate emergency protocols and initiate the 30-day resilience plan without delay.`
      : level === 'high'
      ? `${cityName} requires heightened monitoring and proactive resource management. Initiate contingency planning.`
      : `${cityName} remains within manageable risk parameters. Continue standard monitoring protocols.`
  }

End of briefing.`
}

export default function VoiceBriefing() {
  const { id }   = useParams()
  const cityId   = id || 'mumbai'

  const [cityMeta, setCityMeta] = useState(null)
  const [scores, setScores]     = useState(null)
  const [weather, setWeather]   = useState(null)
  const [script, setScript]     = useState('')
  const [loading, setLoading]   = useState(true)

  const [playing, setPlaying]   = useState(false)
  const [progress, setProgress] = useState(0)
  const [heights, setHeights]   = useState(() => Array.from({ length: BARS }, () => 8))
  const [speechSupported, setSpeechSupported] = useState(true)
  const [voicesReady, setVoicesReady]         = useState(false)

  const utteranceRef  = useRef(null)
  const waveTimerRef  = useRef(null)
  const progTimerRef  = useRef(null)
  const durationRef   = useRef(0)
  const elapsedRef    = useRef(0)

  // ── Check speech synthesis support ──────────────────────────
  useEffect(() => {
    if (!window.speechSynthesis) {
      setSpeechSupported(false)
      return
    }
    // Voices may load async in some browsers
    const loadVoices = () => {
      const v = window.speechSynthesis.getVoices()
      if (v.length > 0) setVoicesReady(true)
    }
    loadVoices()
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices)
  }, [])

  // ── Load city data ────────────────────────────────────────────
  useEffect(() => {
    stopAll()
    setLoading(true)
    setProgress(0)

    async function loadData() {
      try {
        const coreKey = Object.keys(CORE_META).find(
          k => k === cityId.toLowerCase() || CORE_META[k].name.toLowerCase() === cityId.toLowerCase()
        )
        let meta, coords

        if (coreKey) {
          meta   = CORE_META[coreKey]
          coords = meta.coords
        } else {
          const geo = await geocodeCity(cityId)
          if (geo) {
            const parts = geo.displayName.split(', ')
            coords = { lat: geo.lat, lng: geo.lng }
            meta   = { name: geo.name || parts[0], country: parts[parts.length - 1], coords }
          } else {
            meta   = CORE_META.mumbai
            coords = meta.coords
          }
        }

        setCityMeta(meta)
        const w = await fetchWeather(coords.lat, coords.lng)
        setWeather(w)
        const s = computeRiskScores(w, meta.name, meta.country)
        setScores(s)
        setScript(generateScript(meta.name, meta.country, s, w))
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
    return () => stopAll()
  }, [cityId])

  // ── Internal helpers ─────────────────────────────────────────
  function stopAll() {
    window.speechSynthesis?.cancel()
    clearInterval(waveTimerRef.current)
    clearInterval(progTimerRef.current)
    setPlaying(false)
    setHeights(Array.from({ length: BARS }, () => 8))
  }

  function pickVoice() {
    const voices = window.speechSynthesis.getVoices()
    return (
      voices.find(v => v.name.includes('Google') && v.lang === 'en-US') ||
      voices.find(v => v.lang === 'en-US') ||
      voices.find(v => v.lang === 'en-GB') ||
      voices.find(v => v.lang.startsWith('en')) ||
      null
    )
  }

  function startWaveAnimation() {
    clearInterval(waveTimerRef.current)
    waveTimerRef.current = setInterval(() => {
      setHeights(Array.from({ length: BARS }, (_, i) => {
        // Deterministic-looking wave based on index + time, no Math.random for visual
        const t   = Date.now() / 150
        const val = Math.abs(Math.sin(t + i * 0.4) * 28 + Math.sin(t * 1.7 + i * 0.7) * 12) + 6
        return Math.min(56, val)
      }))
    }, 80)
  }

  function startProgressTimer(estimatedMs) {
    clearInterval(progTimerRef.current)
    elapsedRef.current = 0
    durationRef.current = estimatedMs
    progTimerRef.current = setInterval(() => {
      elapsedRef.current += 100
      const pct = Math.min(100, (elapsedRef.current / durationRef.current) * 100)
      setProgress(pct)
      if (pct >= 100) clearInterval(progTimerRef.current)
    }, 100)
  }

  // ── Play ─────────────────────────────────────────────────────
  function startSpeech() {
    if (!script || !window.speechSynthesis) return
    window.speechSynthesis.cancel()

    const utter    = new SpeechSynthesisUtterance(script)
    utter.rate     = 0.9
    utter.pitch    = 1.0
    utter.volume   = 1.0
    const voice    = pickVoice()
    if (voice) utter.voice = voice

    // Estimated duration: ~130ms per character at rate 0.9
    const estimatedMs = script.length * 130

    utter.onstart = () => {
      setPlaying(true)
      startWaveAnimation()
      startProgressTimer(estimatedMs)
    }

    utter.onend = () => {
      setPlaying(false)
      setProgress(100)
      clearInterval(waveTimerRef.current)
      clearInterval(progTimerRef.current)
      setHeights(Array.from({ length: BARS }, () => 8))
    }

    utter.onerror = (e) => {
      // 'interrupted' fires when user manually stops — not an error
      if (e.error === 'interrupted' || e.error === 'canceled') return
      console.error('Speech error:', e.error)
      setPlaying(false)
      clearInterval(waveTimerRef.current)
      clearInterval(progTimerRef.current)
      setHeights(Array.from({ length: BARS }, () => 8))
    }

    utteranceRef.current = utter
    window.speechSynthesis.speak(utter)
  }

  // ── Toggle play/pause ────────────────────────────────────────
  function handleToggle() {
    if (!speechSupported) return

    if (playing) {
      // Pause
      window.speechSynthesis.pause()
      setPlaying(false)
      clearInterval(waveTimerRef.current)
      clearInterval(progTimerRef.current)
      setHeights(Array.from({ length: BARS }, () => 8))
    } else {
      if (window.speechSynthesis.paused) {
        // Resume
        window.speechSynthesis.resume()
        setPlaying(true)
        startWaveAnimation()
        // Resume progress from where we left off
        startProgressTimer(durationRef.current - elapsedRef.current)
      } else {
        // Fresh start
        setProgress(0)
        startSpeech()
      }
    }
  }

  // ── Replay from beginning ────────────────────────────────────
  function handleReplay() {
    stopAll()
    setProgress(0)
    setTimeout(() => startSpeech(), 100)
  }

  // ── Stop completely ──────────────────────────────────────────
  function handleStop() {
    stopAll()
    setProgress(0)
  }

  // ── Render ───────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-6 flex flex-col items-center justify-center" style={{ minHeight: 400 }}>
        <motion.div
          className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
          style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
        >
          <RefreshCw size={20} style={{ color: '#F59E0B' }} />
        </motion.div>
        <p className="mono text-xs" style={{ color: '#4A6080' }}>Loading briefing data...</p>
      </div>
    )
  }

  const level      = scores ? getRiskLevel(scores.overall) : 'moderate'
  const LEVEL_COLOR = { critical: '#EF4444', high: '#F59E0B', moderate: '#00E5C3', low: '#22C55E' }
  const col        = LEVEL_COLOR[level]
  const estSeconds = Math.round(script.length * 0.13)

  return (
    <div className="p-6 max-w-2xl space-y-5">
      <PageHeader
        icon={Mic}
        eyebrow="AUDIO INTELLIGENCE"
        title="Voice Briefing"
        subtitle="EcoTwin AI narrates real-time city risk summaries from live data"
        badge="LIVE VOICE"
        badgeColor="#F59E0B"
      />

      {cityMeta && (
        <div className="flex items-center gap-3 flex-wrap">
          <MapPin size={13} style={{ color: '#4A6080' }} />
          <span className="mono text-xs" style={{ color: '#B8CCDF' }}>{cityMeta.name}, {cityMeta.country}</span>
          {scores && (
            <>
              <span className="mono text-xs px-2 py-0.5 rounded"
                style={{ background: `${col}15`, color: col, border: `1px solid ${col}30` }}>
                Risk {scores.overall} · {level.toUpperCase()}
              </span>
              {weather && (
                <span className="mono text-xs" style={{ color: '#4A6080' }}>
                  {weather.temperature}°C · {weather.humidity}% humidity
                </span>
              )}
            </>
          )}
        </div>
      )}

      {/* Speech not supported warning */}
      {!speechSupported && (
        <div className="glass rounded-xl px-4 py-3" style={{ border: '1px solid rgba(245,158,11,0.3)' }}>
          <p className="mono text-xs" style={{ color: '#F59E0B' }}>
            ⚠ Speech synthesis not supported in this browser. Try Chrome or Edge for voice playback.
          </p>
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass corner-mark rounded-2xl p-8 space-y-7"
        style={{ border: `1px solid ${col}15` }}
      >
        <div className="text-center">
          <p className="mono text-[10px] uppercase tracking-widest mb-1" style={{ color: '#2A3A55' }}>Now Briefing</p>
          <p className="display font-bold text-2xl" style={{ color: '#E4EEF8' }}>{cityMeta?.name ?? cityId}</p>
          <p className="mono text-xs mt-1" style={{ color: '#4A6080' }}>
            Live Risk Briefing · EcoTwin AI · {new Date().toLocaleTimeString()}
          </p>
        </div>

        {/* Waveform — deterministic animation, no Math.random */}
        <div className="flex items-end justify-center gap-1" style={{ height: 64 }}>
          {heights.map((h, i) => (
            <motion.div
              key={i}
              className="rounded-full flex-shrink-0"
              style={{
                width: 5,
                background: playing
                  ? `linear-gradient(to top, ${col}, #22D3EE)`
                  : 'rgba(28,42,64,0.6)',
                boxShadow: playing ? `0 0 6px ${col}60` : 'none',
              }}
              animate={{ height: playing ? h : 8 }}
              transition={{ duration: 0.1, ease: 'easeOut' }}
            />
          ))}
        </div>

        {/* Progress bar */}
        <div>
          <div className="data-bar-track">
            <motion.div
              className="data-bar-fill"
              style={{
                background: `linear-gradient(90deg, ${col}, #22D3EE)`,
                boxShadow: `0 0 8px ${col}80`,
                width: `${progress}%`,
                transition: 'width 0.1s linear',
              }}
            />
          </div>
          <div className="flex justify-between mt-1.5">
            <span className="mono text-[10px]" style={{ color: '#2A3A55' }}>
              {Math.round((progress / 100) * estSeconds)}s
            </span>
            <span className="mono text-[10px]" style={{ color: '#2A3A55' }}>
              ~{estSeconds}s
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4">

          {/* Stop / Reset */}
          <motion.button
            onClick={handleStop}
            className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
            style={{ background: 'rgba(28,42,64,0.4)', border: '1px solid rgba(28,42,64,0.6)' }}
            whileHover={{ scale: 1.05, borderColor: 'rgba(239,68,68,0.3)' }}
            whileTap={{ scale: 0.95 }}
            title="Stop"
          >
            <RefreshCw size={14} style={{ color: '#4A6080' }} />
          </motion.button>

          {/* Play / Pause */}
          <motion.button
            onClick={handleToggle}
            disabled={!speechSupported}
            className="w-14 h-14 rounded-2xl flex items-center justify-center cursor-pointer"
            style={{
              background: `${col}10`,
              border: `1.5px solid ${col}50`,
              boxShadow: playing ? `0 0 24px ${col}30` : 'none',
              opacity: speechSupported ? 1 : 0.4,
            }}
            whileHover={speechSupported ? { scale: 1.06, boxShadow: `0 0 28px ${col}40` } : {}}
            whileTap={speechSupported ? { scale: 0.94 } : {}}
          >
            <AnimatePresence mode="wait">
              {playing ? (
                <motion.div key="pause"
                  initial={{ scale: 0.7 }} animate={{ scale: 1 }} exit={{ scale: 0.7 }}>
                  <Pause size={22} style={{ color: col }} fill="currentColor" />
                </motion.div>
              ) : (
                <motion.div key="play"
                  initial={{ scale: 0.7 }} animate={{ scale: 1 }} exit={{ scale: 0.7 }}>
                  <Play size={22} style={{ color: col, marginLeft: 2 }} fill="currentColor" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>

          {/* Replay from beginning */}
          <motion.button
            onClick={handleReplay}
            disabled={!speechSupported}
            className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
            style={{
              background: 'rgba(28,42,64,0.4)',
              border: '1px solid rgba(28,42,64,0.6)',
              opacity: speechSupported ? 1 : 0.4,
            }}
            whileHover={speechSupported ? { scale: 1.05, borderColor: `${col}40` } : {}}
            whileTap={speechSupported ? { scale: 0.95 } : {}}
            title="Replay from beginning"
          >
            <RotateCcw size={14} style={{ color: '#4A6080' }} />
          </motion.button>

        </div>

        {/* Status line */}
        <p className="text-center mono text-[10px]" style={{ color: '#2A3A55' }}>
          {!speechSupported
            ? 'Voice not supported — read transcript below'
            : playing
            ? 'Playing via browser speech synthesis...'
            : progress >= 100
            ? 'Briefing complete — press replay to hear again'
            : progress > 0
            ? 'Paused — press play to continue'
            : 'Press play to hear the AI voice briefing'}
        </p>
      </motion.div>

      {/* Transcript — unchanged layout */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass rounded-xl p-5"
        style={{ border: '1px solid rgba(28,42,64,0.5)' }}
      >
        <p className="mono text-[10px] uppercase tracking-widest mb-3" style={{ color: '#2A3A55' }}>
          Live Transcript
        </p>
        <p className="text-sm leading-relaxed" style={{ color: '#8AA0BC' }}>{script}</p>
      </motion.div>
    </div>
  )
}
