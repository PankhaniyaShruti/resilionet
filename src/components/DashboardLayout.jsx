import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import Sidebar from './Sidebar'
import TopNavbar from './TopNavbar'

const SIDEBAR_FULL = 240
const SIDEBAR_MINI = 72

const pageVariants = {
  initial: { opacity: 0, y: 14, filter: 'blur(4px)' },
  enter: {
    opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] }
  },
  exit: {
    opacity: 0, y: -8, filter: 'blur(2px)',
    transition: { duration: 0.22, ease: 'easeIn' }
  },
}

export default function DashboardLayout({ onLogout, user }) {
  const [collapsed, setCollapsed]     = useState(false)
  const [mobileOpen, setMobileOpen]   = useState(false)
  const [isMobile, setIsMobile]       = useState(false)
  const location = useLocation()

  // Detect mobile
  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      if (mobile) setCollapsed(true)
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const sw = isMobile ? 0 : (collapsed ? SIDEBAR_MINI : SIDEBAR_FULL)

  return (
    <div className="min-h-screen" style={{ background: '#020810' }}>

      {/* ── Layer 0: Hex grid drift ── */}
      <div className="hex-grid" aria-hidden="true" />
      <div className="scanlines" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      {/* ── Ambient coloured orbs ── */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <motion.div
          className="absolute rounded-full"
          style={{
            width: 700, height: 700,
            top: -300, left: -200,
            background: 'radial-gradient(circle, rgba(0,229,195,0.055) 0%, transparent 70%)',
          }}
          animate={{ scale: [1, 1.08, 1], x: [0, 20, 0], y: [0, 12, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute rounded-full"
          style={{
            width: 800, height: 600,
            bottom: -300, right: -250,
            background: 'radial-gradient(circle, rgba(99,102,241,0.05) 0%, transparent 70%)',
          }}
          animate={{ scale: [1, 1.06, 1], x: [0, -15, 0], y: [0, -20, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
        />
        <motion.div
          className="absolute rounded-full"
          style={{
            width: 500, height: 400,
            top: '40%', right: '10%',
            background: 'radial-gradient(circle, rgba(59,130,246,0.03) 0%, transparent 70%)',
          }}
          animate={{ scale: [1, 1.12, 1] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        />
      </div>

      {/* ── Mobile overlay backdrop ── */}
      <AnimatePresence>
        {isMobile && mobileOpen && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-30"
            style={{ background: 'rgba(2,8,16,0.7)', backdropFilter: 'blur(4px)' }}
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Sidebar ── */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        isMobile={isMobile}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        onLogout={onLogout}
      />

      {/* ── Top Navbar ── */}
      <TopNavbar
        sidebarWidth={sw}
        isMobile={isMobile}
        onMenuOpen={() => setMobileOpen(true)}
        onLogout={onLogout}
        user={user}
      />

      {/* ── Main content ── */}
      <main
        className="relative z-10 min-h-screen pt-16"
        style={{
          marginLeft: sw,
          transition: 'margin-left 0.3s cubic-bezier(0.4,0,0.2,1)',
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            variants={pageVariants}
            initial="initial"
            animate="enter"
            exit="exit"
            className="min-h-[calc(100vh-64px)]"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
