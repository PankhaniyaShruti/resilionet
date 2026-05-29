import { motion } from 'framer-motion'

const CONFIG = {
  critical: { color: '#EF4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.25)' },
  high:     { color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.25)' },
  moderate: { color: '#00E5C3', bg: 'rgba(0,229,195,0.1)',  border: 'rgba(0,229,195,0.25)' },
  low:      { color: '#22C55E', bg: 'rgba(34,197,94,0.1)',  border: 'rgba(34,197,94,0.25)' },
}

export default function AlertBadge({ level = 'moderate', pulse = true }) {
  const c = CONFIG[level] || CONFIG.moderate
  return (
    <motion.span
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full mono text-[10px] font-semibold uppercase"
      style={{ color: c.color, background: c.bg, border: `1px solid ${c.border}` }}
    >
      {pulse && (
        <motion.span
          className="w-1.5 h-1.5 rounded-full"
          style={{ background: c.color, boxShadow: `0 0 5px ${c.color}` }}
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        />
      )}
      {level}
    </motion.span>
  )
}
