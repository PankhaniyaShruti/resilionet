import { motion } from 'framer-motion'
import { useCountUp } from '../hooks/useCountUp'

function getRiskMeta(score) {
  if (score >= 75) return { label: 'Critical', color: '#EF4444', glow: 'rgba(239,68,68,0.4)', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)' }
  if (score >= 55) return { label: 'High',     color: '#F59E0B', glow: 'rgba(245,158,11,0.4)', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)' }
  if (score >= 35) return { label: 'Moderate', color: '#00E5C3', glow: 'rgba(0,229,195,0.4)',  bg: 'rgba(0,229,195,0.08)',  border: 'rgba(0,229,195,0.2)' }
  return               { label: 'Low',      color: '#22C55E', glow: 'rgba(34,197,94,0.4)',   bg: 'rgba(34,197,94,0.08)',  border: 'rgba(34,197,94,0.2)' }
}

/**
 * RiskGauge — circular SVG progress gauge with animated stroke
 *
 * Props:
 *   score    number  0–100
 *   label    string  "Water Risk"
 *   icon     LucideIcon
 *   delay    number ms  entrance delay
 *   size     number  svg size in px (default 100)
 */
export default function RiskGauge({ score, label, icon: Icon, delay = 0, size = 100 }) {
  const meta    = getRiskMeta(score)
  const count   = useCountUp(score, 1000, delay)
  const R       = size * 0.42
  const cx      = size / 2
  const cy      = size / 2
  const circumference = 2 * Math.PI * R
  const filled  = (count / 100) * circumference

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: delay / 1000, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-xl p-4 relative overflow-hidden group corner-mark"
      style={{ background: meta.bg, border: `1px solid ${meta.border}` }}
      whileHover={{ scale: 1.03, transition: { duration: 0.18 } }}
    >
      {/* Background radial glow */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-400 rounded-xl"
        style={{ background: `radial-gradient(ellipse at 50% 100%, ${meta.glow.replace('0.4','0.12')} 0%, transparent 70%)` }}
      />

      <div className="flex items-center gap-3 relative z-10">
        {/* SVG Gauge */}
        <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* Outer decorative ring */}
            <circle
              cx={cx} cy={cy} r={R + 6}
              fill="none"
              stroke={meta.color}
              strokeWidth="0.5"
              strokeDasharray="2 4"
              opacity="0.3"
            />
            {/* Track */}
            <circle
              cx={cx} cy={cy} r={R}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="6"
            />
            {/* Filled arc */}
            <motion.circle
              cx={cx} cy={cy} r={R}
              fill="none"
              stroke={meta.color}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - filled}
              transform={`rotate(-90 ${cx} ${cy})`}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: circumference - filled }}
              transition={{ duration: 1.2, delay: delay / 1000 + 0.1, ease: [0.4, 0, 0.2, 1] }}
              style={{ filter: `drop-shadow(0 0 4px ${meta.color})` }}
            />
            {/* Center score */}
            <text
              x={cx} y={cy - 4}
              textAnchor="middle"
              fill={meta.color}
              fontSize={size * 0.2}
              fontWeight="700"
              fontFamily="JetBrains Mono"
              style={{ filter: `drop-shadow(0 0 6px ${meta.color})` }}
            >
              {count}
            </text>
            <text
              x={cx} y={cy + size * 0.12}
              textAnchor="middle"
              fill="rgba(139,152,170,0.7)"
              fontSize={size * 0.1}
              fontFamily="DM Sans"
            >
              /100
            </text>
          </svg>

          {/* Icon positioned at bottom center */}
          {Icon && (
            <div
              className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-6 h-6 rounded-md flex items-center justify-center"
              style={{ background: meta.bg, border: `1px solid ${meta.border}` }}
            >
              <Icon size={11} style={{ color: meta.color }} />
            </div>
          )}
        </div>

        {/* Label block */}
        <div>
          <p className="text-[11px] text-[#4A6080] uppercase tracking-wider mb-1">{label}</p>
          <span
            className="mono text-[11px] px-2 py-0.5 rounded-full font-semibold"
            style={{ color: meta.color, background: meta.bg, border: `1px solid ${meta.border}` }}
          >
            {meta.label}
          </span>
        </div>
      </div>
    </motion.div>
  )
}
