import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Zap, Mail, Lock, User, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function AuthPage({ onAuth }) {
  const [mode, setMode]           = useState('login')   // 'login' | 'signup'
  const [email, setEmail]         = useState('')
  const [password, setPassword]   = useState('')
  const [name, setName]           = useState('')
  const [showPwd, setShowPwd]     = useState(false)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')
  const [success, setSuccess]     = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError(''); setSuccess('')
    setLoading(true)
    try {
      if (mode === 'signup') {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        })
        if (err) throw err
        if (data.user && !data.session) {
          setSuccess('Account created! Check your email to verify, then log in.')
        } else if (data.session) {
          onAuth(data.session.user)
        }
      } else {
        const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
        if (err) throw err
        onAuth(data.user)
      }
    } catch (err) {
      setError(err.message || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center relative"
      style={{ background: '#020810' }}
    >
      {/* Background effects */}
      <div className="hex-grid" aria-hidden="true" />
      <div className="scanlines" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      {/* Ambient orbs */}
      <motion.div
        className="fixed rounded-full pointer-events-none"
        style={{ width: 700, height: 700, top: -300, left: -200,
          background: 'radial-gradient(circle, rgba(0,229,195,0.06) 0%, transparent 70%)' }}
        animate={{ scale: [1, 1.08, 1], x: [0, 20, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="fixed rounded-full pointer-events-none"
        style={{ width: 600, height: 500, bottom: -200, right: -150,
          background: 'radial-gradient(circle, rgba(99,102,241,0.05) 0%, transparent 70%)' }}
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        {/* Card */}
        <div
          className="rounded-2xl p-8"
          style={{
            background: 'rgba(8,13,26,0.92)',
            border: '1px solid rgba(28,42,64,0.8)',
            backdropFilter: 'blur(20px)',
            boxShadow: '0 0 60px rgba(0,229,195,0.04), 0 24px 80px rgba(0,0,0,0.6)',
          }}
        >
          {/* Logo */}
          <div className="flex flex-col items-center mb-8">
            <motion.div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 relative overflow-hidden"
              style={{ background: 'rgba(0,229,195,0.1)', border: '1px solid rgba(0,229,195,0.25)' }}
              whileHover={{ scale: 1.05 }}
            >
              <motion.div
                className="absolute inset-0 rounded-2xl"
                style={{ background: 'conic-gradient(from 0deg, transparent 60%, rgba(0,229,195,0.3) 100%)' }}
                animate={{ rotate: 360 }}
                transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
              />
              <Zap size={24} style={{ color: '#00E5C3', position: 'relative', zIndex: 1 }} fill="currentColor" />
            </motion.div>
            <h1 className="display text-xl font-bold" style={{ color: '#E4EEF8' }}>ResilioNet</h1>
            <p className="mono text-xs mt-1" style={{ color: '#00E5C3', opacity: 0.8 }}>powered by EcoTwin AI</p>
          </div>

          {/* Mode toggle */}
          <div
            className="flex p-1 rounded-xl mb-6"
            style={{ background: 'rgba(28,42,64,0.3)', border: '1px solid rgba(28,42,64,0.5)' }}
          >
            {[['login', 'Sign In'], ['signup', 'Create Account']].map(([m, label]) => (
              <button
                key={m}
                onClick={() => { setMode(m); setError(''); setSuccess('') }}
                className="flex-1 py-2 rounded-lg text-sm font-medium mono cursor-pointer transition-all"
                style={{
                  background: mode === m ? 'rgba(0,229,195,0.1)' : 'transparent',
                  border: `1px solid ${mode === m ? 'rgba(0,229,195,0.25)' : 'transparent'}`,
                  color: mode === m ? '#00E5C3' : '#4A6080',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-1.5">
                <label className="mono text-xs" style={{ color: '#4A6080' }}>Full Name</label>
                <div
                  className="flex items-center gap-3 px-4 py-3 rounded-xl"
                  style={{ background: 'rgba(28,42,64,0.3)', border: '1px solid rgba(28,42,64,0.6)' }}
                >
                  <User size={14} style={{ color: '#4A6080', flexShrink: 0 }} />
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Your name"
                    className="flex-1 bg-transparent outline-none text-sm"
                    style={{ color: '#E4EEF8' }}
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="mono text-xs" style={{ color: '#4A6080' }}>Email</label>
              <div
                className="flex items-center gap-3 px-4 py-3 rounded-xl"
                style={{ background: 'rgba(28,42,64,0.3)', border: '1px solid rgba(28,42,64,0.6)' }}
              >
                <Mail size={14} style={{ color: '#4A6080', flexShrink: 0 }} />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="flex-1 bg-transparent outline-none text-sm"
                  style={{ color: '#E4EEF8' }}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="mono text-xs" style={{ color: '#4A6080' }}>Password</label>
              <div
                className="flex items-center gap-3 px-4 py-3 rounded-xl"
                style={{ background: 'rgba(28,42,64,0.3)', border: '1px solid rgba(28,42,64,0.6)' }}
              >
                <Lock size={14} style={{ color: '#4A6080', flexShrink: 0 }} />
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="flex-1 bg-transparent outline-none text-sm"
                  style={{ color: '#E4EEF8' }}
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="cursor-pointer"
                  style={{ color: '#4A6080' }}
                >
                  {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Error / Success */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 px-4 py-3 rounded-xl"
                  style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}
                >
                  <AlertCircle size={13} style={{ color: '#EF4444', flexShrink: 0 }} />
                  <p className="text-xs" style={{ color: '#EF4444' }}>{error}</p>
                </motion.div>
              )}
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 px-4 py-3 rounded-xl"
                  style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }}
                >
                  <CheckCircle size={13} style={{ color: '#22C55E', flexShrink: 0 }} />
                  <p className="text-xs" style={{ color: '#22C55E' }}>{success}</p>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.01 }}
              whileTap={{ scale: loading ? 1 : 0.98 }}
              className="w-full py-3 rounded-xl text-sm font-semibold mono cursor-pointer"
              style={{
                background: loading ? 'rgba(0,229,195,0.06)' : 'rgba(0,229,195,0.12)',
                border: '1px solid rgba(0,229,195,0.3)',
                color: loading ? '#2A3A55' : '#00E5C3',
                boxShadow: loading ? 'none' : '0 0 20px rgba(0,229,195,0.1)',
              }}
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </motion.button>
          </form>

          <p className="mono text-[10px] text-center mt-6" style={{ color: '#2A3A55' }}>
            ResilioNet · EcoTwin AI · Hackathon 2026
          </p>
        </div>
      </motion.div>
    </div>
  )
}
