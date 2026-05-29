import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Brain, Sparkles, RefreshCw } from 'lucide-react'

/**
 * StreamingText — renders AI-generated text token by token
 *
 * Props:
 *   text      string    — full text to stream (when not using real API)
 *   isLoading boolean   — show thinking state
 *   isDone    boolean   — streaming finished
 *   speed     number    — characters per tick (default 3)
 *   onRetry   function  — optional retry callback
 */
export default function StreamingText({
  text = '',
  isLoading = false,
  isDone = false,
  speed = 3,
  onRetry,
}) {
  const [displayed, setDisplayed] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const indexRef = useRef(0)
  const timerRef = useRef(null)

  // Reset + start streaming when text changes
  useEffect(() => {
    if (!text) return
    setDisplayed('')
    setIsStreaming(true)
    indexRef.current = 0

    timerRef.current = setInterval(() => {
      indexRef.current += speed
      if (indexRef.current >= text.length) {
        setDisplayed(text)
        setIsStreaming(false)
        clearInterval(timerRef.current)
      } else {
        setDisplayed(text.slice(0, indexRef.current))
      }
    }, 16)

    return () => clearInterval(timerRef.current)
  }, [text, speed])

  // Format markdown-style headings
  function renderFormatted(raw) {
    return raw.split('\n').map((line, i) => {
      if (line.startsWith('## ')) {
        return (
          <p key={i} className="display font-semibold text-sm mt-5 mb-2"
            style={{ color: '#00E5C3', textShadow: '0 0 12px rgba(0,229,195,0.3)' }}>
            {line.replace('## ', '')}
          </p>
        )
      }
      if (line.startsWith('• ')) {
        return (
          <div key={i} className="flex gap-2 mb-1.5 text-sm text-[#B8CCDF]">
            <span style={{ color: '#00E5C3', flexShrink: 0, marginTop: 1 }}>›</span>
            <span>{line.replace('• ', '')}</span>
          </div>
        )
      }
      if (line.trim() === '') return <div key={i} className="h-2" />
      return <p key={i} className="text-sm text-[#8AA0BC] mb-1 leading-relaxed">{line}</p>
    })
  }

  return (
    <div className="glass corner-mark rounded-xl overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center justify-between px-5 py-3"
        style={{ borderBottom: '1px solid rgba(28,42,64,0.6)' }}
      >
        <div className="flex items-center gap-2">
          <motion.div
            animate={isStreaming || isLoading ? { rotate: 360 } : { rotate: 0 }}
            transition={isStreaming || isLoading ? { duration: 2, repeat: Infinity, ease: 'linear' } : {}}
          >
            <Brain size={14} className="text-teal" style={{ color: '#00E5C3' }} />
          </motion.div>
          <span className="display font-semibold text-sm" style={{ color: '#E4EEF8' }}>
            EcoTwin AI Resilience Plan
          </span>
          <AnimatePresence>
            {isStreaming && (
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="mono text-[9px] px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(0,229,195,0.1)', color: '#00E5C3', border: '1px solid rgba(0,229,195,0.2)' }}
              >
                GENERATING
              </motion.span>
            )}
            {isDone && !isStreaming && (
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mono text-[9px] px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(34,197,94,0.1)', color: '#22C55E', border: '1px solid rgba(34,197,94,0.2)' }}
              >
                COMPLETE
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        {onRetry && isDone && (
          <motion.button
            onClick={onRetry}
            className="flex items-center gap-1 text-[11px] text-[#4A6080] hover:text-[#00E5C3] transition-colors cursor-pointer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <RefreshCw size={11} />
            Regenerate
          </motion.button>
        )}
      </div>

      {/* Content area */}
      <div className="px-5 py-4 min-h-[200px]">
        <AnimatePresence mode="wait">
          {isLoading && !text ? (
            /* Thinking skeleton */
            <motion.div
              key="thinking"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              <div className="flex items-center gap-2 mb-4">
                <motion.div
                  className="flex gap-1"
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  {[0, 1, 2].map(i => (
                    <motion.span
                      key={i}
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: '#00E5C3' }}
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </motion.div>
                <span className="mono text-[11px] text-[#4A6080]">EcoTwin AI is analysing risk signals...</span>
              </div>
              {[85, 70, 55, 90, 65].map((w, i) => (
                <div key={i} className="shimmer h-3 rounded" style={{ width: `${w}%`, animationDelay: `${i * 0.1}s` }} />
              ))}
            </motion.div>
          ) : (
            /* Streaming content */
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`leading-relaxed ${isStreaming ? 'streaming-cursor' : ''}`}
            >
              {renderFormatted(displayed)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
