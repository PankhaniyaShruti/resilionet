import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bell, AlertOctagon, AlertTriangle, CheckCircle,
  Sliders, Send, RefreshCw, Database
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import GlowButton from '../components/GlowButton'
import AlertBadge from '../components/AlertBadge'
import { fetchWeather, computeRiskScores, getRiskLevel, fetchWorldBankRisk } from '../api/weatherApi'
import { supabase } from '../lib/supabase'

// Must match your Supabase cities table rows (id matches cities.id from DB)
const CITY_CONFIGS = [
  { name: 'Mumbai',   country: 'India',    lat: 19.0760, lng: 72.8777 },
  { name: 'Delhi',    country: 'India',    lat: 28.6139, lng: 77.2090 },
  { name: 'Nairobi',  country: 'Kenya',    lat: -1.2921, lng: 36.8219 },
  { name: 'Cairo',    country: 'Egypt',    lat: 30.0444, lng: 31.2357 },
  { name: 'Jakarta',  country: 'Indonesia',lat: -6.2088, lng: 106.8456 },
]

const SEV_COLOR = { critical: '#EF4444', high: '#F59E0B', moderate: '#00E5C3' }
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.07 } } }
const row = {
  hidden:  { opacity: 0, x: -14 },
  visible: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 280, damping: 28 } },
}

function formatTimestamp(ts) {
  if (!ts) return '—'
  const d = new Date(ts)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
    ' · ' + d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

// Build live alerts from real weather scores
function buildLiveAlerts(cities, thresholds) {
  const alerts = []
  const now = new Date()
  cities.forEach((city) => {
    const { name, scores } = city
    const checks = [
      { resource: 'Water',   score: scores.water,   threshold: thresholds.Water   },
      { resource: 'Food',    score: scores.food,    threshold: thresholds.Food    },
      { resource: 'Energy',  score: scores.energy,  threshold: thresholds.Energy  },
      { resource: 'Overall', score: scores.overall, threshold: thresholds.Overall },
    ]
    checks.forEach(({ resource, score, threshold }) => {
      if (score >= threshold) {
        const severity = score >= 80 ? 'critical' : score >= 65 ? 'high' : 'moderate'
        alerts.push({
          id:       `live-${name}-${resource}`,
          city:     name,
          type:     resource,
          score,
          msg:      `${resource} risk ${score}/100 exceeded threshold (${threshold})`,
          time:     now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          severity,
          source:   'live',
        })
      }
    })
  })
  const order = { critical: 0, high: 1, moderate: 2 }
  return alerts.sort((a, b) => order[a.severity] - order[b.severity] || b.score - a.score)
}

export default function AlertCentre() {
  const [cities, setCities]         = useState([])
  const [loading, setLoading]       = useState(true)
  const [toasts, setToasts]         = useState([])
  const [thresholds, setThresholds] = useState({ Water: 75, Food: 70, Energy: 80, Overall: 65 })

  // Supabase state
  const [dbAlerts, setDbAlerts]       = useState([])
  const [dbLoading, setDbLoading]     = useState(true)
  const [savingAlert, setSavingAlert] = useState(false)
  const [activeTab, setActiveTab]     = useState('live')

  // Supabase cities id map (name -> id)
  const [cityIdMap, setCityIdMap] = useState({})

  useEffect(() => { loadCities(); fetchDbAlerts(); fetchCityIds() }, [])

  async function fetchCityIds() {
    try {
      const { data } = await supabase.from('cities').select('id, name')
      if (data) {
        const map = {}
        data.forEach(c => { map[c.name] = c.id })
        setCityIdMap(map)
      }
    } catch (err) {
      console.error('fetchCityIds error:', err)
    }
  }

  async function loadCities() {
    setLoading(true)
    try {
      const results = await Promise.all(
        CITY_CONFIGS.map(async (c) => {
          const [weather, wbData] = await Promise.all([
            fetchWeather(c.lat, c.lng),
            fetchWorldBankRisk(c.country),
          ])
          const scores  = computeRiskScores(weather, c.name, c.country, wbData)
          const level   = getRiskLevel(scores.overall)
          return { ...c, scores, level, weather }
        })
      )
      setCities(results)
    } catch (err) {
      console.error('City load error:', err)
    } finally {
      setLoading(false)
    }
  }

  async function fetchDbAlerts() {
    setDbLoading(true)
    try {
      // Join with cities table to get city name
      const { data, error } = await supabase
        .from('alerts')
        .select(`
          id,
          alert_type,
          message,
          risk_score,
          sent_via,
          created_at,
          cities ( name, country )
        `)
        .order('created_at', { ascending: false })
        .limit(30)

      if (error) throw error

      // Normalise to display format
      const normalised = (data || []).map(a => ({
        id:       a.id,
        city:     a.cities?.name || 'Unknown',
        type:     a.alert_type,
        score:    a.risk_score,
        msg:      a.message,
        severity: a.risk_score >= 80 ? 'critical' : a.risk_score >= 65 ? 'high' : 'moderate',
        time:     formatTimestamp(a.created_at),
        sentVia:  a.sent_via,
        source:   'db',
      }))
      setDbAlerts(normalised)
    } catch (err) {
      console.error('Supabase fetch error:', err)
      setDbAlerts([])
    } finally {
      setDbLoading(false)
    }
  }

  async function fireAlert() {
    const toastId = Date.now()
    setToasts(t => [...t, toastId])
    setTimeout(() => setToasts(t => t.filter(x => x !== toastId)), 5000)

    const liveAlerts = buildLiveAlerts(cities, thresholds)
    const topAlert = liveAlerts[0]
    if (!topAlert) return

    setSavingAlert(true)
    try {
      // Get city_id from our cached map
      const cityId = cityIdMap[topAlert.city] || null

      // Insert using ACTUAL alerts table columns:
      // id, city_id (fk), alert_type, message, risk_score, sent_via, created_at
      const { error } = await supabase.from('alerts').insert({
        city_id:    cityId,
        alert_type: topAlert.type,
        message:    topAlert.msg,
        risk_score: topAlert.score,
        sent_via:   'WhatsApp,Email,Slack',
      })
      if (error) throw error
      await fetchDbAlerts()
    } catch (err) {
      console.error('Supabase insert error:', err)
    } finally {
      setSavingAlert(false)
    }
  }

  const liveAlerts     = buildLiveAlerts(cities, thresholds)
  const displayAlerts  = activeTab === 'live' ? liveAlerts : dbAlerts
  const isHistoryLoading = activeTab === 'history' && dbLoading

  return (
    <div className="p-6 space-y-5">
      <PageHeader
        icon={Bell}
        eyebrow="ALERT CONTROL CENTRE"
        title="Threshold Monitoring"
        subtitle="Live alerts fire when real risk scores from Open-Meteo data cross configured thresholds"
        badge={loading ? 'LOADING...' : `${liveAlerts.length} LIVE ALERTS`}
        badgeColor="#EF4444"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => { loadCities(); fetchDbAlerts() }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs mono cursor-pointer"
              style={{ background: 'rgba(0,229,195,0.07)', border: '1px solid rgba(0,229,195,0.2)', color: '#00E5C3' }}
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
            <GlowButton icon={Send} variant="red" onClick={fireAlert} loading={savingAlert}>
              Simulate Alert
            </GlowButton>
          </div>
        }
      />

      {/* Toast notifications */}
      <div className="fixed top-20 right-6 z-50 space-y-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map(id => (
            <motion.div
              key={id}
              initial={{ opacity: 0, x: 60, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 300, damping: 28 }}
              className="glass rounded-xl px-4 py-3 flex items-center gap-3 pointer-events-auto"
              style={{ border: '1px solid rgba(0,229,195,0.25)', minWidth: 300, maxWidth: 360, boxShadow: '0 0 24px rgba(0,229,195,0.1)' }}
            >
              <CheckCircle size={16} style={{ color: '#00E5C3', flexShrink: 0 }} />
              <div>
                <p className="display font-semibold text-sm" style={{ color: '#00E5C3' }}>Alert Dispatched</p>
                <p className="text-xs mt-0.5" style={{ color: '#4A6080' }}>Saved to Supabase · Threshold breach dispatched</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {loading ? (
        <div className="glass rounded-2xl p-12 flex flex-col items-center gap-4" style={{ border: '1px solid rgba(28,42,64,0.5)' }}>
          <motion.div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(0,229,195,0.08)', border: '1px solid rgba(0,229,195,0.2)' }}
            animate={{ rotate: 360 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          >
            <RefreshCw size={18} style={{ color: '#00E5C3' }} />
          </motion.div>
          <p className="mono text-xs" style={{ color: '#4A6080' }}>Fetching live risk data from all 5 cities via Open-Meteo...</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_320px] gap-5">

          {/* Alert log */}
          <div className="space-y-3">
            {/* Tab switcher */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 p-1 rounded-xl"
                style={{ background: 'rgba(28,42,64,0.3)', border: '1px solid rgba(28,42,64,0.5)' }}>
                {[
                  ['live',    'Live Alerts',      liveAlerts.length],
                  ['history', 'Supabase History', dbAlerts.length],
                ].map(([tab, label, count]) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium mono cursor-pointer transition-all"
                    style={{
                      background: activeTab === tab ? 'rgba(0,229,195,0.1)' : 'transparent',
                      border: `1px solid ${activeTab === tab ? 'rgba(0,229,195,0.25)' : 'transparent'}`,
                      color: activeTab === tab ? '#00E5C3' : '#4A6080',
                    }}
                  >
                    {label}
                    <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px]"
                      style={{ background: 'rgba(28,42,64,0.5)', color: activeTab === tab ? '#00E5C3' : '#2A3A55' }}>
                      {count}
                    </span>
                  </button>
                ))}
              </div>
              <span className="mono text-[10px]" style={{ color: '#4A6080' }}>
                {activeTab === 'live'
                  ? `${liveAlerts.length} alerts firing now`
                  : `${dbAlerts.length} saved to Supabase`}
              </span>
            </div>

            {/* Loading skeleton for history */}
            {isHistoryLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="glass rounded-xl px-5 py-4" style={{ border: '1px solid rgba(28,42,64,0.4)' }}>
                    <div className="h-3 w-1/3 rounded mb-2" style={{ background: 'rgba(28,42,64,0.4)' }} />
                    <div className="h-2 w-2/3 rounded" style={{ background: 'rgba(28,42,64,0.3)' }} />
                  </div>
                ))}
              </div>
            ) : displayAlerts.length === 0 ? (
              <div className="glass rounded-xl px-5 py-8 text-center" style={{ border: '1px solid rgba(34,197,94,0.2)' }}>
                <CheckCircle size={28} style={{ color: '#22C55E', margin: '0 auto 12px' }} />
                <p className="display font-semibold" style={{ color: '#22C55E' }}>
                  {activeTab === 'live' ? 'All Systems Normal' : 'No Saved Alerts Yet'}
                </p>
                <p className="mono text-xs mt-1" style={{ color: '#4A6080' }}>
                  {activeTab === 'live'
                    ? 'No cities are currently exceeding configured thresholds'
                    : 'Click "Simulate Alert" to save a real alert to Supabase'}
                </p>
              </div>
            ) : (
              <motion.div variants={stagger} initial="hidden" animate="visible" className="space-y-2">
                {displayAlerts.map((alert) => {
                  const col = SEV_COLOR[alert.severity] || '#00E5C3'
                  return (
                    <motion.div
                      key={alert.id}
                      variants={row}
                      className="glass corner-mark rounded-xl px-5 py-4 flex items-center gap-4"
                      style={{ border: `1px solid ${col}20` }}
                      whileHover={{ borderColor: `${col}40`, boxShadow: `0 0 16px ${col}08`, transition: { duration: 0.15 } }}
                    >
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: `${col}10`, border: `1px solid ${col}20` }}>
                        {alert.severity === 'critical'
                          ? <AlertOctagon size={16} style={{ color: col }} />
                          : <AlertTriangle size={16} style={{ color: col }} />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <span className="display font-semibold text-sm" style={{ color: '#E4EEF8' }}>{alert.city}</span>
                          <AlertBadge level={alert.severity} pulse={false} />
                          <span className="mono text-[10px] px-1.5 py-0.5 rounded"
                            style={{ background: 'rgba(28,42,64,0.5)', color: '#4A6080' }}>
                            {alert.type} · {alert.score}
                          </span>
                          {alert.source === 'db' && (
                            <span className="mono text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1"
                              style={{ background: 'rgba(0,229,195,0.06)', color: '#00E5C3', border: '1px solid rgba(0,229,195,0.12)' }}>
                              <Database size={9} /> Supabase
                            </span>
                          )}
                        </div>
                        <p className="text-xs truncate" style={{ color: '#4A6080' }}>{alert.msg}</p>
                        {alert.sentVia && (
                          <p className="text-[10px] mt-0.5 mono" style={{ color: '#2A3A55' }}>
                            Sent via: {alert.sentVia}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                        <span className="mono text-[10px]" style={{ color: '#2A3A55' }}>{alert.time}</span>
                        <motion.span
                          className="w-2 h-2 rounded-full"
                          style={{ background: col, boxShadow: `0 0 6px ${col}` }}
                          animate={{ opacity: [1, 0.4, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                      </div>
                    </motion.div>
                  )
                })}
              </motion.div>
            )}
          </div>

          {/* Threshold config panel */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="glass corner-mark rounded-xl p-5 space-y-5 h-fit"
          >
            <div className="flex items-center gap-2">
              <Sliders size={14} style={{ color: '#00E5C3' }} />
              <p className="display font-semibold text-sm" style={{ color: '#E4EEF8' }}>Alert Thresholds</p>
            </div>

            <div className="space-y-4">
              {Object.entries(thresholds).map(([resource, val]) => {
                const col = val >= 80 ? '#EF4444' : val >= 65 ? '#F59E0B' : '#00E5C3'
                return (
                  <div key={resource}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <motion.div
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ background: '#00E5C3', boxShadow: '0 0 4px #00E5C3' }}
                          animate={{ opacity: [1, 0.4, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                        <span className="text-xs font-medium" style={{ color: '#B8CCDF' }}>{resource}</span>
                      </div>
                      <span className="mono text-sm font-bold" style={{ color: col }}>{val}</span>
                    </div>
                    <input
                      type="range" min={40} max={95} value={val}
                      onChange={e => setThresholds(t => ({ ...t, [resource]: +e.target.value }))}
                      className="w-full h-1 rounded-full appearance-none cursor-pointer"
                      style={{
                        background: `linear-gradient(to right, ${col} 0%, ${col} ${((val - 40) / 55) * 100}%, rgba(28,42,64,0.6) ${((val - 40) / 55) * 100}%, rgba(28,42,64,0.6) 100%)`,
                        accentColor: col,
                      }}
                    />
                  </div>
                )
              })}
            </div>

            {/* Live city scores mini-table */}
            {cities.length > 0 && (
              <div className="pt-3 space-y-2" style={{ borderTop: '1px solid rgba(28,42,64,0.5)' }}>
                <p className="mono text-[10px] uppercase tracking-widest" style={{ color: '#2A3A55' }}>Live City Scores</p>
                {cities.map(c => {
                  const col = c.level === 'critical' ? '#EF4444' : c.level === 'high' ? '#F59E0B' : '#00E5C3'
                  return (
                    <div key={c.name} className="flex items-center justify-between">
                      <span className="mono text-[11px]" style={{ color: '#4A6080' }}>{c.name}</span>
                      <span className="mono text-[11px] font-bold" style={{ color: col }}>{c.scores.overall}</span>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="pt-3 space-y-2.5" style={{ borderTop: '1px solid rgba(28,42,64,0.5)' }}>
              <p className="mono text-[10px] uppercase tracking-widest" style={{ color: '#2A3A55' }}>Notify via</p>
              {['WhatsApp (configured)', 'Email: admin@resilionet.ai', 'Slack #crisis-alerts'].map(ch => (
                <div key={ch} className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#00E5C3', boxShadow: '0 0 4px #00E5C3' }} />
                  <span className="mono text-[11px]" style={{ color: '#4A6080' }}>{ch}</span>
                </div>
              ))}
            </div>

            <GlowButton onClick={fireAlert} size="md" loading={savingAlert}>
              <Send size={13} />
              Simulate Alert
            </GlowButton>
          </motion.div>

        </div>
      )}
    </div>
  )
}
