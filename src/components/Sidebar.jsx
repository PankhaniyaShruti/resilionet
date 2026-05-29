import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Globe, BarChart2, Brain, Mic, Bell,
  Zap, Shield, ChevronRight, Activity, LogOut, X
} from 'lucide-react'
import { useState } from 'react'

const NAV = [
  { to: '/',            icon: Globe,    label: 'Threat Map',        badge: null, desc: 'Global risk overview' },
  { to: '/city/mumbai', icon: BarChart2,label: 'City Intelligence',  badge: '5',  desc: 'Real-time city data' },
  { to: '/plan/mumbai', icon: Brain,    label: 'AI Resilience Plan', badge: null, desc: 'EcoTwin AI planner' },
  { to: '/voice',       icon: Mic,      label: 'Voice Briefing',     badge: null, desc: 'Audio AI briefings' },
  { to: '/alerts',      icon: Bell,     label: 'Alert Centre',       badge: '●',  desc: 'Critical thresholds' },
]

const sidebarVariants = {
  hidden: { x: -240, opacity: 0 },
  visible: {
    x: 0, opacity: 1,
    transition: { type: 'spring', stiffness: 280, damping: 30, staggerChildren: 0.06 }
  }
}

const itemVariants = {
  hidden:  { x: -16, opacity: 0 },
  visible: { x: 0,   opacity: 1, transition: { type: 'spring', stiffness: 300, damping: 30 } }
}

export default function Sidebar({ collapsed, setCollapsed, isMobile, mobileOpen, setMobileOpen, onLogout }) {
  const location = useLocation()
  const [hovered, setHovered] = useState(null)

  // Mobile: slide in/out; Desktop: always visible with collapse toggle
  const isVisible = isMobile ? mobileOpen : true
  const width = isMobile ? 260 : (collapsed ? 72 : 240)

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.aside
          key="sidebar"
          variants={isMobile ? undefined : sidebarVariants}
          initial={isMobile ? { x: -280 } : 'hidden'}
          animate={isMobile ? { x: 0 } : 'visible'}
          exit={isMobile ? { x: -280 } : undefined}
          transition={isMobile ? { type: 'spring', stiffness: 280, damping: 30 } : undefined}
          className="fixed left-0 top-0 h-screen z-40 flex flex-col"
          style={{
            width,
            transition: isMobile ? undefined : 'width 0.3s cubic-bezier(0.4,0,0.2,1)',
            background: 'rgba(8,13,26,0.97)',
            backdropFilter: 'blur(20px)',
            borderRight: '1px solid rgba(28,42,64,0.8)',
            boxShadow: '4px 0 24px rgba(0,0,0,0.4)',
          }}
        >
          {/* ── Logo area ── */}
          <div
            className="relative flex items-center px-4 py-5"
            style={{ borderBottom: '1px solid rgba(28,42,64,0.6)' }}
          >
            {/* Logo icon */}
            <div className="relative flex-shrink-0">
              <motion.div
                className="w-9 h-9 rounded-lg flex items-center justify-center relative overflow-hidden"
                style={{ background: 'rgba(0,229,195,0.1)', border: '1px solid rgba(0,229,195,0.25)' }}
                whileHover={{ scale: 1.05 }}
              >
                <motion.div
                  className="absolute inset-0 rounded-lg"
                  style={{ background: 'conic-gradient(from 0deg, transparent 60%, rgba(0,229,195,0.3) 100%)' }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
                />
                <Zap size={16} className="text-teal relative z-10" fill="currentColor" />
              </motion.div>
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-teal dot-live" />
            </div>

            <AnimatePresence>
              {(!collapsed || isMobile) && (
                <motion.div
                  className="ml-3 overflow-hidden"
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <p className="display text-bright font-bold text-sm leading-none tracking-tight whitespace-nowrap">
                    ResilioNet
                  </p>
                  <p className="mono text-teal text-[9px] mt-1 leading-none whitespace-nowrap opacity-80">
                    powered by EcoTwin AI
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Desktop collapse toggle */}
            {!isMobile && (
              <motion.button
                className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full
                           flex items-center justify-center z-10 cursor-pointer"
                style={{
                  background: '#0C1221',
                  border: '1px solid rgba(28,42,64,0.9)',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
                }}
                onClick={() => setCollapsed(!collapsed)}
                whileHover={{ scale: 1.1, borderColor: 'rgba(0,229,195,0.4)' }}
                whileTap={{ scale: 0.95 }}
              >
                <motion.div animate={{ rotate: collapsed ? 0 : 180 }} transition={{ duration: 0.25 }}>
                  <ChevronRight size={10} className="text-dim" />
                </motion.div>
              </motion.button>
            )}

            {/* Mobile close button */}
            {isMobile && (
              <motion.button
                className="ml-auto w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                style={{ background: 'rgba(28,42,64,0.4)', border: '1px solid rgba(28,42,64,0.6)' }}
                onClick={() => setMobileOpen(false)}
                whileTap={{ scale: 0.95 }}
              >
                <X size={14} style={{ color: '#4A6080' }} />
              </motion.button>
            )}
          </div>

          {/* Section label */}
          <AnimatePresence>
            {(!collapsed || isMobile) && (
              <motion.p
                className="px-4 pt-4 pb-2 text-[10px] font-semibold text-muted uppercase tracking-widest"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                Navigation
              </motion.p>
            )}
          </AnimatePresence>

          {/* Nav items */}
          <nav className="flex-1 px-2 space-y-0.5 overflow-y-auto overflow-x-hidden">
            {NAV.map(({ to, icon: Icon, label, badge, desc }) => {
              const isActive = to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(to.split('/')[1] ? '/' + to.split('/')[1] : to)

              return (
                <motion.div key={to} variants={itemVariants} className="relative">
                  <NavLink
                    to={to}
                    onMouseEnter={() => setHovered(to)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    {({ isActive: navActive }) => (
                      <motion.div
                        className={`relative flex items-center rounded-lg px-3 py-2.5 transition-colors duration-150 ${(collapsed && !isMobile) ? 'justify-center' : 'gap-3'}`}
                        style={
                          navActive
                            ? {
                                background: 'rgba(0,229,195,0.07)',
                                border: '1px solid rgba(0,229,195,0.18)',
                                boxShadow: '0 0 16px rgba(0,229,195,0.06)',
                              }
                            : { border: '1px solid transparent' }
                        }
                        whileHover={!navActive ? { background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(28,42,64,0.5)' } : {}}
                        whileTap={{ scale: 0.98 }}
                      >
                        {navActive && (
                          <motion.div
                            layoutId="activeBar"
                            className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r"
                            style={{ background: '#00E5C3', boxShadow: '0 0 6px #00E5C3' }}
                            transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                          />
                        )}

                        <div className="relative flex-shrink-0">
                          <Icon
                            size={17}
                            className={navActive ? 'text-teal' : 'text-dim'}
                            style={navActive ? { filter: 'drop-shadow(0 0 4px rgba(0,229,195,0.5))' } : {}}
                          />
                        </div>

                        <AnimatePresence>
                          {(!collapsed || isMobile) && (
                            <motion.div
                              className="flex-1 min-w-0 overflow-hidden"
                              initial={{ opacity: 0, width: 0 }}
                              animate={{ opacity: 1, width: 'auto' }}
                              exit={{ opacity: 0, width: 0 }}
                              transition={{ duration: 0.2 }}
                            >
                              <p className={`display text-sm font-medium whitespace-nowrap ${navActive ? 'text-teal' : 'text-soft'}`}>
                                {label}
                              </p>
                              <p className="text-[10px] text-muted whitespace-nowrap mt-0.5">{desc}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <AnimatePresence>
                          {(!collapsed || isMobile) && badge && (
                            <motion.span
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              exit={{ scale: 0 }}
                              className="flex-shrink-0 min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center text-[9px] font-bold mono"
                              style={{
                                background: badge > 0 ? 'rgba(239,68,68,0.15)' : 'rgba(0,229,195,0.1)',
                                color: badge > 0 ? '#EF4444' : '#00E5C3',
                                border: `1px solid ${badge > 0 ? 'rgba(239,68,68,0.3)' : 'rgba(0,229,195,0.2)'}`,
                              }}
                            >
                              {badge}
                            </motion.span>
                          )}
                        </AnimatePresence>

                        {/* Collapsed tooltip — desktop only */}
                        <AnimatePresence>
                          {!isMobile && collapsed && hovered === to && (
                            <motion.div
                              className="absolute left-full ml-2 px-3 py-2 rounded-lg pointer-events-none z-50"
                              style={{
                                background: '#0C1221',
                                border: '1px solid rgba(28,42,64,0.9)',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                                whiteSpace: 'nowrap',
                              }}
                              initial={{ opacity: 0, x: -4 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: -4 }}
                              transition={{ duration: 0.15 }}
                            >
                              <p className="display text-sm font-medium text-bright">{label}</p>
                              <p className="text-[10px] text-dim mt-0.5">{desc}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    )}
                  </NavLink>
                </motion.div>
              )
            })}
          </nav>

          {/* Footer */}
          <div style={{ borderTop: '1px solid rgba(28,42,64,0.6)' }} className="p-3">
            <AnimatePresence>
              {(!collapsed || isMobile) ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#00E5C3' }} />
                      <span className="relative inline-flex rounded-full h-2 w-2 dot-live" />
                    </span>
                    <span className="text-[11px] text-dim">All systems operational</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Activity size={10} className="text-muted" />
                    <span className="mono text-[10px] text-muted">5 cities · 14 threats</span>
                  </div>
                  <div className="flex items-center justify-between pt-1" style={{ borderTop: '1px solid rgba(28,42,64,0.4)' }}>
                    <div className="flex items-center gap-1.5">
                      <Shield size={9} className="text-muted" />
                      <span className="mono text-[9px] text-muted">EcoTwin AI v2.6.1</span>
                    </div>
                    {onLogout && (
                      <motion.button
                        onClick={onLogout}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg cursor-pointer"
                        style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)', color: '#EF4444' }}
                        whileHover={{ background: 'rgba(239,68,68,0.14)' }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <LogOut size={9} />
                        <span className="mono text-[9px]">Logout</span>
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#00E5C3' }} />
                    <span className="relative inline-flex rounded-full h-2 w-2 dot-live" />
                  </span>
                  {onLogout && (
                    <motion.button
                      onClick={onLogout}
                      className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer mt-1"
                      style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)', color: '#EF4444' }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <LogOut size={12} />
                    </motion.button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
