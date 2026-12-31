import { useEffect, useState } from 'react'

export function useFlight(fromStart=false) {
  const [time, setTime] = useState(() => fromStart && window.matchMedia && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof requestAnimationFrame==='function' ? 0 : 1)
  useEffect(() => {
    if (!window.requestAnimationFrame || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let start: number | undefined
    function run(now: number) {
      start ??= now
      const t = Math.min(1, (now - start) / 1150)
      setTime(t)
      if (t < 1) frame = requestAnimationFrame(run)
    }
    frame = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame)
  }, [])
  return time
}
