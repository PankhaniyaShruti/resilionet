import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'

/**
 * GlowButton — neon CTA button with click ripple
 *
 * Props:
 *   children  ReactNode
 *   onClick   function
 *   variant   'teal' | 'red' | 'ghost'
 *   size      'sm' | 'md' | 'lg'
 *   loading   boolean
 *   icon      LucideIcon (optional, left)
 *   disabled  boolean
 */

const VARIANTS = {
  teal: {
    bg:     'rgba(0,229,195,0.07)',
    border: 'rgba(0,229,195,0.28)',
    color:  '#00E5C3',
    glow:   'rgba(0,229,195,0.18)',
    hoverBg:'rgba(0,229,195,0.12)',
  },
  red: {
    bg:     'rgba(239,68,68,0.07)',
    border: 'rgba(239,68,68,0.3)',
    color:  '#EF4444',
    glow:   'rgba(239,68,68,0.2)',
    hoverBg:'rgba(239,68,68,0.12)',
  },
  ghost: {
    bg:     'rgba(255,255,255,0.03)',
    border: 'rgba(255,255,255,0.08)',
    color:  '#8AA0BC',
    glow:   'rgba(255,255,255,0.05)',
    hoverBg:'rgba(255,255,255,0.06)',
  },
}

const SIZES = {
  sm: { px: '12px', py: '7px', text: '12px', icon: 12 },
  md: { px: '18px', py: '10px', text: '13px', icon: 14 },
  lg: { px: '24px', py: '13px', text: '15px', icon: 16 },
}

export default function GlowButton({
  children,
  onClick,
  variant = 'teal',
  size = 'md',
  loading = false,
  icon: Icon,
  disabled = false,
}) {
  const [ripples, setRipples] = useState([])
  const v = VARIANTS[variant]
  const s = SIZES[size]

  function handleClick(e) {
    if (disabled || loading) return
    // Create ripple at click position
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const id = Date.now()
    setRipples(r => [...r, { id, x, y }])
    setTimeout(() => setRipples(r => r.filter(rp => rp.id !== id)), 600)
    onClick?.(e)
  }

  return (
    <motion.button
      onClick={handleClick}
      disabled={disabled || loading}
      className="relative overflow-hidden rounded-xl font-semibold cursor-pointer select-none"
      style={{
        background: v.bg,
        border: `1px solid ${v.border}`,
        color: v.color,
        padding: `${s.py} ${s.px}`,
        fontSize: s.text,
        fontFamily: 'Space Grotesk, sans-serif',
        opacity: disabled ? 0.4 : 1,
      }}
      whileHover={!disabled ? {
        background: v.hoverBg,
        borderColor: v.color + '55',
        boxShadow: `0 0 20px ${v.glow}, 0 0 40px ${v.glow.replace('0.18','0.06')}`,
        y: -2,
        transition: { duration: 0.18 }
      } : {}}
      whileTap={!disabled ? { scale: 0.97, y: 0 } : {}}
    >
      {/* Ripples */}
      <AnimatePresence>
        {ripples.map(({ id, x, y }) => (
          <motion.span
            key={id}
            className="absolute rounded-full pointer-events-none"
            style={{
              left: x, top: y,
              width: 8, height: 8,
              marginLeft: -4, marginTop: -4,
              background: v.color + '40',
            }}
            initial={{ scale: 0, opacity: 0.8 }}
            animate={{ scale: 18, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          />
        ))}
      </AnimatePresence>

      {/* Content */}
      <span className="relative z-10 flex items-center gap-2">
        {loading ? (
          <motion.span
            className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent"
            style={{ borderTopColor: 'transparent' }}
            animate={{ rotate: 360 }}
            transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
          />
        ) : Icon ? (
          <Icon size={s.icon} />
        ) : null}
        {children}
      </span>
    </motion.button>
  )
}
