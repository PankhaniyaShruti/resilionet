import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import DashboardLayout  from './components/DashboardLayout'
import ThreatMap        from './pages/ThreatMap'
import CityIntelligence from './pages/CityIntelligence'
import ResiliencePlan   from './pages/ResiliencePlan'
import VoiceBriefing    from './pages/VoiceBriefing'
import AlertCentre      from './pages/AlertCentre'
import AuthPage         from './pages/AuthPage'

export default function App() {
  const [user, setUser] = useState(undefined) // undefined = loading

  useEffect(() => {
    // Check for existing session
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    setUser(null)
  }

  // Loading splash
  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#020810' }}>
        <div className="hex-grid" aria-hidden="true" />
        <div className="space-y-3 text-center">
          <div className="w-10 h-10 rounded-xl mx-auto flex items-center justify-center"
            style={{ background: 'rgba(0,229,195,0.08)', border: '1px solid rgba(0,229,195,0.2)' }}>
            <div className="w-4 h-4 rounded-full animate-pulse" style={{ background: '#00E5C3' }} />
          </div>
          <p className="mono text-xs" style={{ color: '#4A6080' }}>Initialising ResilioNet...</p>
        </div>
      </div>
    )
  }

  // Not logged in — show auth
  if (!user) {
    return <AuthPage onAuth={(u) => setUser(u)} />
  }

  // Logged in — show app
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout onLogout={handleLogout} user={user} />}>
          <Route path="/"          element={<ThreatMap />} />
          <Route path="/city/:id"  element={<CityIntelligence />} />
          <Route path="/plan/:id"  element={<ResiliencePlan />} />
          <Route path="/voice/:id" element={<VoiceBriefing />} />
          <Route path="/voice"     element={<VoiceBriefing />} />
          <Route path="/alerts"    element={<AlertCentre />} />
          <Route path="*"          element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
