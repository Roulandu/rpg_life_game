import { useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { ballSkin } from './ballSkin'
import { netFrame, paintNet } from './netFlight'

function draw(c: CanvasRenderingContext2D, t: number, side: number, shot?: string) {
  const frame = netFrame(t, side, shot)
  const { x, y, radius, ground } = frame
  c.setTransform(1.5, 0, 0, 1.5, 0, 0)
  c.clearRect(0, 0, 600, 250)
  c.save()
  c.translate(x, ground)
  c.scale(radius * 1.45, radius * 0.32)
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  shadow.addColorStop(0, 'rgba(5,15,9,0.7)')
  shadow.addColorStop(1, 'transparent')
  c.fillStyle = shadow
  c.fillRect(-1, -1, 2, 2)
  c.restore()
  c.save()
  c.translate(x, y)
  c.scale(radius, radius)
  ballSkin(c, side * (Math.min(0.76, t) * 11 + (1 - Math.exp(-Math.max(0, t - 0.76) * 4)) * 1.9))
  c.restore()
  paintNet(c, frame)
}

function playInView(node: HTMLCanvasElement, play: () => void) {
  if (!window.IntersectionObserver) { play(); return }
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < 0.75) return
    observer.disconnect()
    play()
  }, { threshold: 0.75, rootMargin: '0px 0px -65px' })
  observer.observe(node)
  return observer
}

/** 依进球方和射门选择演绎，比赛没有逐帧轨迹。 */
export function NetCam({ home, shot }: { home: boolean; shot?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [run, replay] = useState(0)
  useEffect(() => {
    if (!window.requestAnimationFrame || !window.matchMedia) return
    const node = canvas.current
    if (!node) return
    const c = node.getContext('2d')
    if (!c) return
    const side = home ? -1 : 1
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let start = 0
    function tick(now: number) {
      start ||= now
      const t = (now - start) / 1000
      draw(c!, motion.matches && !run ? 0.85 : t, side, shot)
      if ((!motion.matches || run) && t < 2.2) frame = requestAnimationFrame(tick)
    }
    const startClip = () => { frame = requestAnimationFrame(tick) }
    const observer = run ? startClip() : playInView(node, startClip)
    return () => { observer?.disconnect(); cancelAnimationFrame(frame) }
  }, [run, home, shot])
  return (
    <button type="button" aria-label="重看入网演绎" onClick={() => replay(run + 1)}
      className="relative my-2 block w-full overflow-hidden rounded-xl bg-cover bg-center"
      style={{ backgroundImage: `url(${import.meta.env.BASE_URL}goalline.webp)` }}>
      <canvas ref={canvas} width="900" height="375" aria-hidden="true" className="block w-full" />
      <span className="absolute bottom-1 left-1 flex items-center gap-1 rounded-md bg-black/80 px-2 py-1 text-xs font-semibold text-white">
        <RotateCcw size={13} /> 入网演绎
      </span>
    </button>
  )
}
