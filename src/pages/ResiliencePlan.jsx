import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Brain, Sparkles, Download, RefreshCw, MapPin, Save, CheckCircle } from 'lucide-react'
import { useParams } from 'react-router-dom'
import StreamingText from '../components/StreamingText'
import GlowButton from '../components/GlowButton'
import PageHeader from '../components/PageHeader'
import AlertBadge from '../components/AlertBadge'
import { fetchWeather, geocodeCity, computeRiskScores, getRiskLevel } from '../api/weatherApi'
import { supabase } from '../lib/supabase'

const CORE_META = {
  mumbai:   { name: 'Mumbai',   country: 'India',     population: '21.4M', importDep: 68, coords: { lat: 19.0760, lng: 72.8777 } },
  delhi:    { name: 'Delhi',    country: 'India',     population: '33M',   importDep: 71, coords: { lat: 28.6139, lng: 77.2090 } },
  nairobi:  { name: 'Nairobi',  country: 'Kenya',     population: '4.9M',  importDep: 82, coords: { lat: -1.2921, lng: 36.8219 } },
  cairo:    { name: 'Cairo',    country: 'Egypt',     population: '21.3M', importDep: 91, coords: { lat: 30.0444, lng: 31.2357 } },
  jakarta:  { name: 'Jakarta',  country: 'Indonesia', population: '10.6M', importDep: 55, coords: { lat: -6.2088, lng: 106.8456 } },
  karachi:  { name: 'Karachi',  country: 'Pakistan',  population: '16.1M', importDep: 61, coords: { lat: 24.8607, lng: 67.0011 } },
  istanbul: { name: 'Istanbul', country: 'Turkey',    population: '15.8M', importDep: 43, coords: { lat: 41.0082, lng: 28.9784 } },
}

const GROQ_KEY = import.meta.env.VITE_GROQ_API_KEY

async function callGroq(prompt) {
  if (!GROQ_KEY || GROQ_KEY.length < 20) throw new Error('NO_KEY')
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1200,
    }),
  })
  const data = await res.json()
  if (data.choices?.[0]?.message?.content) return data.choices[0].message.content
  throw new Error('Groq API error: ' + JSON.stringify(data))
}

// Fallback streamer when no key
function simulatePlan(cityName, scores, onChunk, onDone) {
  const plan = `## IMMEDIATE ACTIONS (0–7 days)

• Activate emergency water rationing — reduce non-essential consumption by 25% across all districts in ${cityName}
• Deploy mobile water distribution units to highest-deficit zones
• Issue food price stabilisation orders — cap essential commodity margins at 8%
• Fast-track emergency energy procurement from regional grid — target 15% buffer capacity
• Launch public awareness campaign across all major districts in ${cityName}

## 30-DAY RESILIENCE PLAN

• Negotiate upstream water-sharing agreements — minimum daily flow guarantees
• Build 45-day strategic food reserve: cereals and cooking oil prioritised
• Launch demand-side energy management — reduce peak industrial load by 18%
• Establish 12 community early-warning hubs in high-risk wards with offline access
• Redirect 12% of emergency budget to water recycling and solar microgrids

## LONG-TERM STRATEGY (6–18 months)

• Construct 3 groundwater recharge facilities — projected 30% reduction in import dependency
• Partner with regional cooperatives to localise 40% of food supply chain in ${cityName}
• Install rooftop solar on all public buildings — reduce grid dependence by 22%
• Deploy AI-powered monitoring across all wards — real-time anomaly detection

## RISK OUTLOOK

${cityName} faces elevated resource stress. Overall risk is ${scores.overall}/100. Water (${scores.water}), Food (${scores.food}), and Energy (${scores.energy}) all require active management. Immediate actions can reduce overall risk by 15–20 points within 30 days. Initiate resilience protocols without delay.`

  let i = 0
  const iv = setInterval(() => {
    if (i < plan.length) { onChunk(plan.slice(i, i + 5)); i += 5 }
    else { clearInterval(iv); onDone() }
  }, 16)
}

export default function ResiliencePlan() {
  const { id = 'mumbai' } = useParams()

  const [city, setCity]           = useState(null)
  const [scores, setScores]       = useState(null)
  const [weather, setWeather]     = useState(null)
  const [loadingCity, setLoading] = useState(true)

  const [phase, setPhase]         = useState('idle')
  const [planText, setPlanText]   = useState('')
  const [error, setError]         = useState(null)

  // Supabase save state
  const [saving, setSaving]       = useState(false)
  const [saved, setSaved]         = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [dbCityId, setDbCityId]   = useState(null)

  useEffect(() => {
    setLoading(true)
    setPhase('idle')
    setPlanText('')
    setError(null)
    setSaved(false)
    setSaveError(null)
    setDbCityId(null)

    async function loadData() {
      try {
        const coreKey = Object.keys(CORE_META).find(
          k => k === id.toLowerCase() || CORE_META[k].name.toLowerCase() === id.toLowerCase()
        )

        let meta, coords

        if (coreKey) {
          meta   = CORE_META[coreKey]
          coords = meta.coords
        } else {
          const geo = await geocodeCity(id)
          if (geo) {
            const parts = geo.displayName.split(', ')
            coords = { lat: geo.lat, lng: geo.lng }
            meta   = { name: geo.name || parts[0], country: parts[parts.length - 1], population: 'N/A', importDep: null, coords }
          } else {
            meta   = CORE_META.mumbai
            coords = meta.coords
          }
        }

        setCity(meta)

        // Look up city id in Supabase for saving later
        const { data: cityRow } = await supabase
          .from('cities')
          .select('id')
          .ilike('name', meta.name)
          .maybeSingle()
        if (cityRow) setDbCityId(cityRow.id)

        const w = await fetchWeather(coords.lat, coords.lng)
        setWeather(w)
        setScores(computeRiskScores(w, meta.name, meta.country))
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [id])

  async function handleGenerate() {
    if (!city || !scores) return
    setPhase('loading')
    setPlanText('')
    setError(null)
    setSaved(false)
    setSaveError(null)

    const level  = getRiskLevel(scores.overall)
    const prompt = `You are EcoTwin AI, an urban resilience intelligence system. Generate a detailed, actionable resilience plan for ${city.name}, ${city.country}.

LIVE DATA:
- Overall Risk Score: ${scores.overall}/100 (${level})
- Water Risk: ${scores.water}/100
- Food Risk: ${scores.food}/100
- Energy Risk: ${scores.energy}/100
- Current Temperature: ${weather?.temperature ?? 'N/A'}°C
- Humidity: ${weather?.humidity ?? 'N/A'}%
- Wind Speed: ${weather?.wind ?? 'N/A'} km/h
${city.importDep ? `- Import Dependency: ${city.importDep}%` : ''}
${city.population !== 'N/A' ? `- Population: ${city.population}` : ''}

Generate a structured plan with these exact sections:
## IMMEDIATE ACTIONS (0–7 days)
## 30-DAY RESILIENCE PLAN
## LONG-TERM STRATEGY (6–18 months)
## RISK OUTLOOK

Be specific to ${city.name}'s actual geography, climate, and regional context. Include concrete numbers, timelines, and measurable targets. Format each section with bullet points starting with •`

    try {
      const text = await callGroq(prompt)
      setPlanText(text)
      setPhase('streaming')
      setTimeout(() => setPhase('done'), text.length * 4 + 1000)
    } catch (err) {
      console.error('Groq error:', err)
      if (err.message === 'NO_KEY') {
        let full = ''
        simulatePlan(
          city.name, scores,
          (chunk) => { full += chunk; setPlanText(full); setPhase('streaming') },
          () => setPhase('done')
        )
      } else {
        setError('Groq API failed — key may be invalid or expired. Get a free key at console.groq.com')
        setPhase('idle')
      }
    }
  }

  // Save plan to Supabase — uses city_risk table (causal_explanation column) which EXISTS
  // Also tries ai_plans table if it exists (created by seed SQL)
  async function handleSave() {
    if (!planText || !city || !scores) return
    setSaving(true)
    setSaveError(null)

    try {
      // Primary: save to city_risk table (update causal_explanation with AI plan summary)
      if (dbCityId) {
        const summary = planText.split('\n').filter(l => l.trim()).slice(0, 3).join(' | ')
        const { error: riskError } = await supabase
          .from('city_risk')
          .upsert({
            city_id:          dbCityId,
            water_risk:       scores.water,
            food_risk:        scores.food,
            energy_risk:      scores.energy,
            causal_explanation: summary,
            updated_at:       new Date().toISOString(),
          }, { onConflict: 'city_id' })

        if (riskError) throw riskError
      }

      // Secondary: try ai_plans table (created by seed SQL)
      const { error: planError } = await supabase.from('ai_plans').insert({
        city:             city.name,
        country:          city.country,
        water_score:      scores.water,
        food_score:       scores.food,
        energy_score:     scores.energy,
        overall_score:    scores.overall,
        ai_response:      planText,
        weather_temp:     weather?.temperature ?? null,
        weather_humidity: weather?.humidity ?? null,
      })

      // ai_plans error is OK if table doesn't exist yet — city_risk save is the real one
      if (planError && !planError.message?.includes('does not exist')) {
        console.warn('ai_plans insert warning:', planError.message)
      }

      setSaved(true)
    } catch (err) {
      console.error('Supabase save error:', err)
      setSaveError('Save failed: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  function handleRetry() {
    setPhase('idle')
    setPlanText('')
    setError(null)
    setSaved(false)
    setSaveError(null)
  }

  if (loadingCity) {
    return (
      <div className="p-6 flex flex-col items-center justify-center" style={{ minHeight: 400 }}>
        <motion.div
          className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
          style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
        >
          <RefreshCw size={20} style={{ color: '#6366F1' }} />
        </motion.div>
        <p className="mono text-xs" style={{ color: '#4A6080' }}>Fetching live data for {id}...</p>
      </div>
    )
  }

  if (!city || !scores) return null

  const level = getRiskLevel(scores.overall)
  const LEVEL_COLOR = { critical: '#EF4444', high: '#F59E0B', moderate: '#00E5C3', low: '#22C55E' }
  const col = LEVEL_COLOR[level]

  return (
    <div className="p-6 space-y-5 max-w-4xl">
      <PageHeader
        icon={Brain}
        eyebrow="ECOTWIN AI"
        title="AI Resilience Plan"
        subtitle={`Groq-powered urban resilience strategy for ${city.name} — based on live risk data`}
        badge="AI-POWERED"
        badgeColor="#6366F1"
        actions={
          <div className="flex items-center gap-2">
            {phase === 'done' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-2"
              >
                {saved ? (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl"
                    style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }}>
                    <CheckCircle size={13} style={{ color: '#22C55E' }} />
                    <span className="mono text-xs" style={{ color: '#22C55E' }}>Saved to Supabase</span>
                  </div>
                ) : (
                  <GlowButton icon={Save} variant="ghost" size="sm" loading={saving} onClick={handleSave}>
                    Save Plan
                  </GlowButton>
                )}
              </motion.div>
            )}
            {phase === 'done' && (
              <GlowButton icon={Download} variant="ghost" size="sm" onClick={() => window.print()}>
                Export
              </GlowButton>
            )}
          </div>
        }
      />

      {/* City context strip */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-xl px-5 py-3.5 flex items-center gap-5 flex-wrap"
        style={{ border: '1px solid rgba(28,42,64,0.6)' }}
      >
        <div className="flex items-center gap-2">
          <MapPin size={13} style={{ color: '#4A6080' }} />
          <span className="display font-semibold text-sm" style={{ color: '#E4EEF8' }}>{city.name}, {city.country}</span>
          <AlertBadge level={level} pulse={false} />
        </div>
        {[['Overall', scores.overall, col], ['Water', scores.water, '#22D3EE'], ['Food', scores.food, '#22C55E'], ['Energy', scores.energy, '#F59E0B']].map(([label, val, c]) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className="mono text-[10px]" style={{ color: '#2A3A55' }}>{label}</span>
            <span className="mono text-sm font-bold" style={{ color: c }}>{val}</span>
          </div>
        ))}
        {weather && (
          <div className="flex items-center gap-1.5 ml-auto">
            <span className="mono text-[10px]" style={{ color: '#2A3A55' }}>Live Temp</span>
            <span className="mono text-sm font-bold" style={{ color: '#F59E0B' }}>{weather.temperature}°C</span>
          </div>
        )}
      </motion.div>

      {/* Errors */}
      {error && (
        <div className="glass rounded-xl px-5 py-4 space-y-2" style={{ border: '1px solid rgba(239,68,68,0.3)' }}>
          <p className="text-sm font-semibold" style={{ color: '#EF4444' }}>⚠ AI Generation Failed</p>
          <p className="text-xs leading-relaxed" style={{ color: '#8AA0BC' }}>{error}</p>
          <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer"
            className="inline-block mono text-[11px] px-3 py-1.5 rounded-lg mt-1"
            style={{ background: 'rgba(99,102,241,0.1)', color: '#6366F1', border: '1px solid rgba(99,102,241,0.25)' }}>
            Get free Groq API key →
          </a>
        </div>
      )}
      {saveError && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="glass rounded-xl px-4 py-3" style={{ border: '1px solid rgba(239,68,68,0.2)' }}>
          <p className="mono text-xs" style={{ color: '#EF4444' }}>{saveError}</p>
        </motion.div>
      )}

      {/* Main area */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
        {phase === 'idle' ? (
          <div className="glass corner-mark rounded-2xl p-12 flex flex-col items-center text-center gap-6">
            <motion.div
              className="w-20 h-20 rounded-2xl flex items-center justify-center relative"
              style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}
              animate={{ boxShadow: ['0 0 20px rgba(99,102,241,0.1)', '0 0 40px rgba(99,102,241,0.25)', '0 0 20px rgba(99,102,241,0.1)'] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <motion.div
                className="absolute inset-0 rounded-2xl"
                style={{ border: '1px dashed rgba(99,102,241,0.25)' }}
                animate={{ rotate: 360 }}
                transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
              />
              <Brain size={32} style={{ color: '#6366F1' }} />
            </motion.div>
            <div>
              <p className="display font-bold text-xl mb-2" style={{ color: '#E4EEF8' }}>EcoTwin AI Ready</p>
              <p className="text-sm max-w-md" style={{ color: '#4A6080' }}>
                Groq AI will analyse {city.name}'s live risk scores, weather data, and regional context to generate a real, actionable urban resilience plan.
              </p>
            </div>
            <GlowButton icon={Sparkles} onClick={handleGenerate} size="lg" variant="teal">
              Generate Resilience Plan
            </GlowButton>
          </div>
        ) : (
          <StreamingText
            text={planText}
            isLoading={phase === 'loading'}
            isDone={phase === 'done'}
            speed={4}
            onRetry={handleRetry}
          />
        )}
      </motion.div>
    </div>
  )
}
