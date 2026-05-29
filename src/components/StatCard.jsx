import { motion } from 'framer-motion'
import { useCountUp } from '../hooks/useCountUp'

/**
 * StatCard — premium glowing stat card with animated counter
 *
 * Props:
 *   label      string    — "Cities Monitored"
 *   value      number|string — if number, animates up; if string, displays as-is
 *   icon       LucideIcon component
 *   color      hex string  — accent color
 *   delay      number ms   — stagger delay for entrance
 *   suffix     string      — e.g. "M" for 91.5M
 */
export default function StatCard({ label, value, icon: Icon, color, delay = 0, suffix = '' }) {
  const isNumber = typeof value === 'number'
  const animated = useCountUp(isNumber ? value : 0, 1000, delay)
  const display  = isNumber ? `${animated}${suffix}` : value

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0,  scale: 1 }}
      transition={{ duration: 0.5, delay: delay / 1000, ease: [0.22, 1, 0.36, 1] }}
      className="glass corner-mark rounded-xl p-4 relative overflow-hidden group"
      whileHover={{
        y: -3,
        transition: { duration: 0.2 }
      }}
      style={{
        border: `1px solid rgba(255,255,255,0.06)`,
      }}
    >
      {/* Hover glow layer */}
      <motion.div
        className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: `radial-gradient(ellipse at 50% 0%, ${color}14 0%, transparent 70%)`,
        }}
      />

      {/* Top row */}
      <div className="flex items-start justify-between mb-3 relative z-10">
        <p className="text-[11px] text-[#4A6080] uppercase tracking-widest font-medium">{label}</p>
        <motion.div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: `${color}14`, border: `1px solid ${color}25` }}
          whileHover={{ scale: 1.1, rotate: 5 }}
          transition={{ type: 'spring', stiffness: 400 }}
        >
          <Icon size={14} style={{ color }} />
        </motion.div>
      </div>

      {/* Value */}
      <p
        className="display font-bold text-[26px] leading-none relative z-10"
        style={{
          color: '#E4EEF8',
          textShadow: `0 0 24px ${color}30`,
        }}
      >
        {display}
      </p>

      {/* Bottom glow line */}
      <motion.div
        className="absolute bottom-0 left-4 right-4 h-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${color}50, transparent)`,
          opacity: 0,
        }}
        whileHover={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      />

      {/* Side accent */}
      <div
        className="absolute left-0 top-4 bottom-4 w-px"
        style={{
          background: `linear-gradient(to bottom, transparent, ${color}40, transparent)`,
        }}
      />
    </motion.div>
  )
}
