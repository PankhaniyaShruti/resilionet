import { useEffect, useState, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Bell, Settings, Wifi, Clock, X, AlertTriangle, Menu, LogOut, User, Shield, Volume2, VolumeX, Monitor, ChevronRight } from 'lucide-react'
import { fetchWeather, computeRiskScores, getRiskLevel } from '../api/weatherApi'

const PAGE_TITLES = {
  '/': { title: 'Global Threat Map', subtitle: 'Real-time resource crisis monitoring' },
  '/city': { title: 'City Intelligence', subtitle: 'Deep-dive urban resource analytics' },
  '/plan': { title: 'AI Resilience Plan', subtitle: 'AI-generated resilience strategy' },
  '/voice': { title: 'Voice Briefing', subtitle: 'AI-generated operational voice summaries' },
  '/alerts': { title: 'Alert Centre', subtitle: 'Threshold monitoring & notifications' },
}

const CITY_CONFIGS = [
  { id: 'mumbai',   name: 'Mumbai',   country: 'India',   lat: 19.0760, lng: 72.8777 },
  { id: 'cairo',    name: 'Cairo',    country: 'Egypt',   lat: 30.0444, lng: 31.2357 },
  { id: 'karachi',  name: 'Karachi',  country: 'Pakistan',lat: 24.8607, lng: 67.0011 },
]

const LEVEL_COLOR = { critical: '#EF4444', high: '#F59E0B', moderate: '#00E5C3', low: '#22C55E' }

function getPageData(pathname) {
  const key = Object.keys(PAGE_TITLES).find(k => k !== '/' && pathname.startsWith(k)) || '/'
  return PAGE_TITLES[key]
}

function getInitials(user) {
  if (!user) return 'U'
  const fullName = user.user_metadata?.full_name || user.user_metadata?.name || ''
  if (fullName) {
    const parts = fullName.trim().split(' ').filter(Boolean)
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  }
  const email = user.email || ''
  return email.slice(0, 2).toUpperCase()
}

function getUserDisplayName(user) {
  if (!user) return 'User'
  return user.user_metadata?.full_name || user.user_metadata?.name || user.email || 'User'
}

export default function TopNavbar({ sidebarWidth = 180, isMobile, onMenuOpen, onLogout, user }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [search, setSearch]               = useState('')
  const [time, setTime]                   = useState(new Date())
  const [showNotifications, setShowNotifs]= useState(false)
  const [showSearch, setShowSearch]       = useState(false)
  const [loadingSearch, setLoadingSearch] = useState(false)
  const [searchError, setSearchError]     = useState('')
  const [liveNotifications, setLiveNotifs]= useState([])
  const [showUserMenu, setShowUserMenu]   = useState(false)
  const [showSettings, setShowSettings]   = useState(false)
  const [soundEnabled, setSoundEnabled]   = useState(true)
  const [compactView, setCompactView]     = useState(false)
  const [notifAlerts, setNotifAlerts]     = useState(true)

  const userMenuRef    = useRef(null)
  const settingsRef    = useRef(null)
  const notifsRef      = useRef(null)

  const page     = getPageData(location.pathname)
  const initials = getInitials(user)
  const userName = getUserDisplayName(user)

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClick(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setShowUserMenu(false)
      if (settingsRef.current && !settingsRef.current.contains(e.target)) setShowSettings(false)
      if (notifsRef.current && !notifsRef.current.contains(e.target)) setShowNotifs(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // Load live notifications
  useEffect(() => {
    async function loadNotifications() {
      try {
        const results = await Promise.all(
          CITY_CONFIGS.map(async (c) => {
            const weather = await fetchWeather(c.lat, c.lng)
            const scores = computeRiskScores(weather, c.name, c.country)
            const level = getRiskLevel(scores.overall)
            return { name: c.name, scores, level }
          })
        )
        setLiveNotifs(results.map(r => ({
          city: r.name,
          level: r.level,
          text: r.scores.overall >= 75
            ? `${r.name} · CRITICAL — Risk ${r.scores.overall}/100`
            : r.scores.overall >= 60
            ? `${r.name} · High risk ${r.scores.overall}/100`
            : `${r.name} · Moderate risk ${r.scores.overall}/100`,
        })))
      } catch { /* silent */ }
    }
    loadNotifications()
  }, [])

  async function handleSearch(e) {
    if (e.key !== 'Enter') return
    const city = search.trim()
    if (!city) return
    setSearchError('')
    try {
      setLoadingSearch(true)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(city)}&limit=1`
      )
      const data = await response.json()
      if (!data.length) {
        setSearchError('City not found')
        setTimeout(() => setSearchError(''), 3000)
        return
      }
      const cityName = city.toLowerCase().replace(/\s+/g, '-')
      navigate(`/city/${cityName}`)
      setSearch(''); setShowSearch(false)
    } catch {
      setSearchError('Search failed')
      setTimeout(() => setSearchError(''), 3000)
    } finally {
      setLoadingSearch(false)
    }
  }

  const hasAlert = liveNotifications.some(n => n.level === 'critical' || n.level === 'high')

  function closeAll() {
    setShowUserMenu(false)
    setShowSettings(false)
    setShowNotifs(false)
  }

  return (
    <>
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="fixed top-0 right-0 z-40 flex items-center gap-3 px-4"
        style={{
          left: sidebarWidth,
          height: 64,
          background: 'rgba(6,10,20,0.88)',
          backdropFilter: 'blur(14px)',
          borderBottom: '1px solid rgba(28,42,64,0.7)',
          transition: 'left 0.3s cubic-bezier(0.4,0,0.2,1)',
        }}
      >
        {/* Mobile hamburger */}
        {isMobile && (
          <motion.button
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 cursor-pointer"
            style={{ background: 'rgba(28,42,64,0.35)', border: '1px solid rgba(28,42,64,0.6)' }}
            onClick={onMenuOpen}
            whileTap={{ scale: 0.95 }}
          >
            <Menu size={15} color="#B8CCDF" />
          </motion.button>
        )}

        {/* Page title */}
        <div className="flex-1 min-w-0">
          <motion.div key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="font-semibold text-sm truncate" style={{ color: '#E4EEF8' }}>{page.title}</h1>
            <p className="text-[11px] hidden sm:block" style={{ color: '#4A6080' }}>{page.subtitle}</p>
          </motion.div>
        </div>

        {/* Desktop: clock */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl flex-shrink-0"
          style={{ background: 'rgba(28,42,64,0.35)', border: '1px solid rgba(28,42,64,0.6)' }}>
          <Clock size={11} color="#4A6080" />
          <span className="text-xs" style={{ color: '#B8CCDF' }}>{time.toLocaleTimeString()}</span>
        </div>

        {/* Desktop: search */}
        <div className="hidden sm:flex flex-col relative flex-shrink-0">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{
              background: searchError ? 'rgba(239,68,68,0.07)' : 'rgba(28,42,64,0.35)',
              border: searchError ? '1px solid rgba(239,68,68,0.4)' : '1px solid rgba(28,42,64,0.6)',
            }}>
            <Search size={14} color={searchError ? '#EF4444' : '#4A6080'} />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setSearchError('') }}
              onKeyDown={handleSearch}
              placeholder={loadingSearch ? 'Searching...' : 'Search any city...'}
              className="bg-transparent outline-none text-sm w-32 md:w-44"
              style={{ color: searchError ? '#EF4444' : '#E4EEF8' }}
            />
          </div>
        </div>

        {/* Mobile: search icon toggle */}
        {isMobile && (
          <motion.button
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 cursor-pointer"
            style={{ background: 'rgba(28,42,64,0.35)', border: '1px solid rgba(28,42,64,0.6)' }}
            onClick={() => setShowSearch(!showSearch)}
            whileTap={{ scale: 0.95 }}
          >
            <Search size={14} color="#B8CCDF" />
          </motion.button>
        )}

        {/* LIVE badge */}
        <div className="hidden md:flex items-center gap-1 px-3 py-1.5 rounded-xl flex-shrink-0"
          style={{ background: 'rgba(0,229,195,0.05)', border: '1px solid rgba(0,229,195,0.2)' }}>
          <Wifi size={11} color="#00E5C3" />
          <span className="text-[10px] font-semibold" style={{ color: '#00E5C3' }}>LIVE</span>
        </div>

        {/* Bell */}
        <div ref={notifsRef} className="relative">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => { closeAll(); setShowNotifs(v => !v) }}
            className="relative w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 cursor-pointer"
            style={{ background: 'rgba(28,42,64,0.35)', border: '1px solid rgba(28,42,64,0.6)' }}
          >
            <Bell size={15} color="#B8CCDF" />
            {hasAlert && <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />}
          </motion.button>
        </div>

        {/* Desktop: settings + avatar */}
        <div className="hidden sm:flex items-center gap-2">

          {/* Settings button */}
          <div ref={settingsRef} className="relative">
            <motion.button
              whileHover={{ scale: 1.05, rotate: 20 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { closeAll(); setShowSettings(v => !v) }}
              className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
              style={{
                background: showSettings ? 'rgba(0,229,195,0.1)' : 'rgba(28,42,64,0.35)',
                border: showSettings ? '1px solid rgba(0,229,195,0.3)' : '1px solid rgba(28,42,64,0.6)',
              }}
            >
              <Settings size={15} color={showSettings ? '#00E5C3' : '#B8CCDF'} />
            </motion.button>

            {/* Settings Panel */}
            <AnimatePresence>
              {showSettings && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute top-12 right-0 w-[280px] rounded-2xl overflow-hidden z-[200]"
                  style={{
                    background: 'rgba(8,13,26,0.98)',
                    border: '1px solid rgba(28,42,64,0.8)',
                    backdropFilter: 'blur(20px)',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 30px rgba(0,229,195,0.04)',
                  }}
                >
                  {/* Header */}
                  <div className="px-4 py-3 flex items-center justify-between"
                    style={{ borderBottom: '1px solid rgba(28,42,64,0.6)' }}>
                    <div className="flex items-center gap-2">
                      <Settings size={13} color="#00E5C3" />
                      <span className="text-sm font-semibold" style={{ color: '#E4EEF8' }}>Settings</span>
                    </div>
                    <button onClick={() => setShowSettings(false)} style={{ color: '#4A6080' }}>
                      <X size={14} />
                    </button>
                  </div>

                  {/* Settings items */}
                  <div className="p-3 space-y-1">

                    {/* Sound */}
                    <div className="flex items-center justify-between px-3 py-2.5 rounded-xl"
                      style={{ background: 'rgba(28,42,64,0.2)' }}>
                      <div className="flex items-center gap-2.5">
                        {soundEnabled ? <Volume2 size={13} color="#818CF8" /> : <VolumeX size={13} color="#4A6080" />}
                        <span className="text-xs" style={{ color: '#B8CCDF' }}>Alert Sounds</span>
                      </div>
                      <motion.button
                        onClick={() => setSoundEnabled(v => !v)}
                        className="relative w-9 h-5 rounded-full cursor-pointer flex-shrink-0"
                        style={{
                          background: soundEnabled ? 'rgba(0,229,195,0.25)' : 'rgba(28,42,64,0.5)',
                          border: soundEnabled ? '1px solid rgba(0,229,195,0.4)' : '1px solid rgba(28,42,64,0.7)',
                        }}
                      >
                        <motion.div
                          animate={{ x: soundEnabled ? 16 : 2 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                          className="absolute top-0.5 w-4 h-4 rounded-full"
                          style={{ background: soundEnabled ? '#00E5C3' : '#4A6080' }}
                        />
                      </motion.button>
                    </div>

                    {/* Compact View */}
                    <div className="flex items-center justify-between px-3 py-2.5 rounded-xl"
                      style={{ background: 'rgba(28,42,64,0.2)' }}>
                      <div className="flex items-center gap-2.5">
                        <Monitor size={13} color="#818CF8" />
                        <span className="text-xs" style={{ color: '#B8CCDF' }}>Compact View</span>
                      </div>
                      <motion.button
                        onClick={() => setCompactView(v => !v)}
                        className="relative w-9 h-5 rounded-full cursor-pointer flex-shrink-0"
                        style={{
                          background: compactView ? 'rgba(0,229,195,0.25)' : 'rgba(28,42,64,0.5)',
                          border: compactView ? '1px solid rgba(0,229,195,0.4)' : '1px solid rgba(28,42,64,0.7)',
                        }}
                      >
                        <motion.div
                          animate={{ x: compactView ? 16 : 2 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                          className="absolute top-0.5 w-4 h-4 rounded-full"
                          style={{ background: compactView ? '#00E5C3' : '#4A6080' }}
                        />
                      </motion.button>
                    </div>

                    {/* Notifications */}
                    <div className="flex items-center justify-between px-3 py-2.5 rounded-xl"
                      style={{ background: 'rgba(28,42,64,0.2)' }}>
                      <div className="flex items-center gap-2.5">
                        <Bell size={13} color="#818CF8" />
                        <span className="text-xs" style={{ color: '#B8CCDF' }}>Push Notifications</span>
                      </div>
                      <motion.button
                        onClick={() => setNotifAlerts(v => !v)}
                        className="relative w-9 h-5 rounded-full cursor-pointer flex-shrink-0"
                        style={{
                          background: notifAlerts ? 'rgba(0,229,195,0.25)' : 'rgba(28,42,64,0.5)',
                          border: notifAlerts ? '1px solid rgba(0,229,195,0.4)' : '1px solid rgba(28,42,64,0.7)',
                        }}
                      >
                        <motion.div
                          animate={{ x: notifAlerts ? 16 : 2 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                          className="absolute top-0.5 w-4 h-4 rounded-full"
                          style={{ background: notifAlerts ? '#00E5C3' : '#4A6080' }}
                        />
                      </motion.button>
                    </div>

                  </div>

                  {/* Footer */}
                  <div className="px-3 pb-3">
                    <div className="px-3 py-2 rounded-xl text-center"
                      style={{ background: 'rgba(0,229,195,0.04)', border: '1px solid rgba(0,229,195,0.08)' }}>
                      <p className="text-[10px] mono" style={{ color: '#2A3A55' }}>ResilioNet v3.0 · EcoTwin AI</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Avatar / User menu */}
          <div ref={userMenuRef} className="relative">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { closeAll(); setShowUserMenu(v => !v) }}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold cursor-pointer"
              style={{
                color: '#00E5C3',
                background: showUserMenu
                  ? 'linear-gradient(135deg, rgba(0,229,195,0.2), rgba(99,102,241,0.2))'
                  : 'linear-gradient(135deg, rgba(0,229,195,0.12), rgba(99,102,241,0.12))',
                border: showUserMenu ? '1px solid rgba(0,229,195,0.4)' : '1px solid rgba(0,229,195,0.2)',
              }}
            >
              {initials}
            </motion.button>

            {/* User Dropdown */}
            <AnimatePresence>
              {showUserMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute top-12 right-0 w-[240px] rounded-2xl overflow-hidden z-[200]"
                  style={{
                    background: 'rgba(8,13,26,0.98)',
                    border: '1px solid rgba(28,42,64,0.8)',
                    backdropFilter: 'blur(20px)',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 30px rgba(0,229,195,0.04)',
                  }}
                >
                  {/* User info header */}
                  <div className="px-4 py-4"
                    style={{ borderBottom: '1px solid rgba(28,42,64,0.6)' }}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0"
                        style={{
                          color: '#00E5C3',
                          background: 'linear-gradient(135deg, rgba(0,229,195,0.15), rgba(99,102,241,0.15))',
                          border: '1px solid rgba(0,229,195,0.25)',
                        }}>
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: '#E4EEF8' }}>{userName}</p>
                        <p className="text-[11px] truncate" style={{ color: '#4A6080' }}>{user?.email || ''}</p>
                      </div>
                    </div>
                    {/* Online badge */}
                    <div className="flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-lg w-fit"
                      style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.15)' }}>
                      <div className="w-1.5 h-1.5 rounded-full bg-green-500" style={{ boxShadow: '0 0 4px #22C55E' }} />
                      <span className="text-[10px] mono" style={{ color: '#22C55E' }}>Online · Active</span>
                    </div>
                  </div>

                  {/* Menu items */}
                  <div className="p-2 space-y-0.5">
                    <button
                      onClick={() => { navigate('/alerts'); setShowUserMenu(false) }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer group"
                      style={{ background: 'transparent' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(28,42,64,0.4)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <div className="flex items-center gap-2.5">
                        <Bell size={13} color="#B8CCDF" />
                        <span className="text-xs" style={{ color: '#B8CCDF' }}>Alert Centre</span>
                      </div>
                      <ChevronRight size={12} color="#2A3A55" />
                    </button>

                    <button
                      onClick={() => { setShowUserMenu(false); setShowSettings(true) }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer"
                      style={{ background: 'transparent' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(28,42,64,0.4)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <div className="flex items-center gap-2.5">
                        <Settings size={13} color="#B8CCDF" />
                        <span className="text-xs" style={{ color: '#B8CCDF' }}>Preferences</span>
                      </div>
                      <ChevronRight size={12} color="#2A3A55" />
                    </button>

                    <button
                      onClick={() => { setShowUserMenu(false); navigate('/') }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer"
                      style={{ background: 'transparent' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(28,42,64,0.4)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <div className="flex items-center gap-2.5">
                        <Shield size={13} color="#B8CCDF" />
                        <span className="text-xs" style={{ color: '#B8CCDF' }}>Dashboard</span>
                      </div>
                      <ChevronRight size={12} color="#2A3A55" />
                    </button>
                  </div>

                  {/* Divider + Logout */}
                  <div className="p-2 pt-0"
                    style={{ borderTop: '1px solid rgba(28,42,64,0.5)' }}>
                    <button
                      onClick={() => { setShowUserMenu(false); onLogout() }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer mt-1"
                      style={{ background: 'transparent' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.08)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <LogOut size={13} color="#EF4444" />
                      <span className="text-xs" style={{ color: '#EF4444' }}>Sign Out</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.header>

      {/* Mobile search bar */}
      <AnimatePresence>
        {isMobile && showSearch && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="fixed top-16 left-0 right-0 z-40 px-4 py-3"
            style={{ background: 'rgba(6,10,20,0.95)', borderBottom: '1px solid rgba(28,42,64,0.7)' }}
          >
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl"
              style={{ background: 'rgba(28,42,64,0.4)', border: '1px solid rgba(28,42,64,0.7)' }}>
              <Search size={14} color="#4A6080" />
              <input
                autoFocus
                value={search}
                onChange={e => { setSearch(e.target.value); setSearchError('') }}
                onKeyDown={handleSearch}
                placeholder="Search any city..."
                className="flex-1 bg-transparent outline-none text-sm"
                style={{ color: '#E4EEF8' }}
              />
              <button onClick={() => setShowSearch(false)} style={{ color: '#4A6080' }}><X size={14} /></button>
            </div>
            {searchError && <p className="text-xs mt-2 mono" style={{ color: '#EF4444' }}>{searchError}</p>}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notifications dropdown */}
      <AnimatePresence>
        {showNotifications && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="fixed top-20 right-4 z-[100] w-[300px] sm:w-[320px] rounded-2xl p-4"
            style={{
              background: 'rgba(8,13,26,0.97)',
              border: '1px solid rgba(239,68,68,0.15)',
              backdropFilter: 'blur(14px)',
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-sm flex items-center gap-2" style={{ color: '#E4EEF8' }}>
                <AlertTriangle size={14} style={{ color: '#EF4444' }} />
                Live Alerts
              </h2>
              <button onClick={() => setShowNotifs(false)}><X size={16} color="#4A6080" /></button>
            </div>
            <div className="space-y-3">
              {liveNotifications.length === 0 ? (
                <p className="text-xs text-center py-2" style={{ color: '#4A6080' }}>Loading live data...</p>
              ) : (
                liveNotifications.map((item, index) => {
                  const col = LEVEL_COLOR[item.level] ?? '#00E5C3'
                  return (
                    <div key={index} className="rounded-xl p-3"
                      style={{ background: `${col}06`, border: `1px solid ${col}18` }}>
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: col, boxShadow: `0 0 4px ${col}` }} />
                        <p className="text-xs" style={{ color: '#B8CCDF' }}>{item.text}</p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
