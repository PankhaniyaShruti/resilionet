import { motion } from 'framer-motion'

/**
 * PageHeader — futuristic section header used across all pages
 *
 * Props:
 *   icon        LucideIcon
 *   eyebrow     string    — small label above title (e.g. "REAL-TIME INTELLIGENCE")
 *   title       string
 *   subtitle    string
 *   badge       string    — optional right-side badge text
 *   badgeColor  string    — hex (default teal)
 *   actions     ReactNode — optional right-side buttons
 */
export default function PageHeader({
  icon: Icon,
  eyebrow,
  title,
  subtitle,
  badge,
  badgeColor = '#00E5C3',
  actions,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex items-start justify-between mb-6"
    >
      <div className="flex items-start gap-3">
        {Icon && (
          <motion.div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
            style={{
              background: `${badgeColor}12`,
              border: `1px solid ${badgeColor}25`,
              boxShadow: `0 0 16px ${badgeColor}15`,
            }}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.05 }}
          >
            <Icon size={18} style={{ color: badgeColor }} />
          </motion.div>
        )}
        <div>
          {eyebrow && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.05 }}
              className="mono text-[10px] font-semibold uppercase tracking-widest mb-1.5"
              style={{ color: badgeColor, opacity: 0.7 }}
            >
              {eyebrow}
            </motion.p>
          )}
          <motion.h1
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.08 }}
            className="display font-bold text-xl leading-tight"
            style={{ color: '#E4EEF8' }}
          >
            {title}
          </motion.h1>
          {subtitle && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.12 }}
              className="text-sm mt-1"
              style={{ color: '#4A6080' }}
            >
              {subtitle}
            </motion.p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 mt-1">
        {badge && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg"
            style={{
              background: `${badgeColor}10`,
              border: `1px solid ${badgeColor}20`,
            }}
          >
            <motion.span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: badgeColor, boxShadow: `0 0 6px ${badgeColor}` }}
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <span className="mono text-[10px] font-semibold" style={{ color: badgeColor }}>
              {badge}
            </span>
          </motion.div>
        )}
        {actions}
      </div>
    </motion.div>
  )
}
