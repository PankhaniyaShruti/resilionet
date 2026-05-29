import { useEffect, useRef, useState } from 'react'

/**
 * useCountUp — animates a number from 0 to target on mount
 * @param {number} target   - the final number
 * @param {number} duration - ms to complete (default 900)
 * @param {number} delay    - ms before starting (default 0)
 */
export function useCountUp(target, duration = 900, delay = 0) {
  const [count, setCount] = useState(0)
  const frame = useRef(null)

  useEffect(() => {
    let startTime = null
    let timeout = null

    function step(timestamp) {
      if (!startTime) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / duration, 1)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(Math.floor(eased * target))
      if (progress < 1) {
        frame.current = requestAnimationFrame(step)
      } else {
        setCount(target)
      }
    }

    timeout = setTimeout(() => {
      frame.current = requestAnimationFrame(step)
    }, delay)

    return () => {
      clearTimeout(timeout)
      if (frame.current) cancelAnimationFrame(frame.current)
    }
  }, [target, duration, delay])

  return count
}
