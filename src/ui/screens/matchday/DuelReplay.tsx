import { useEffect, useState } from 'react'
import { actionFamily, type KeyMoment } from '../../../domain'
import { Ground } from './DuelPitch'

function useFlight() {
  const [time, setTime] = useState(1)
  useEffect(() => {
    if (!window.requestAnimationFrame || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let start: number | undefined
    function run(now: number) {
      start ??= now
      const t = Math.min(1, (now - start) / 640)
      setTime(t)
      if (t < 1) frame = requestAnimationFrame(run)
    }
    frame = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame)
  }, [])
  return time
}

// 输入坐标是草皮上的投影，飞行中单独计算离地高度和纵深缩放。
function trajectory(id: string, t: number) {
  const [key, aim] = id.split('@')
  const [x, y] = aim.replace('!', '').split(',').map(Number)
  const shot = actionFamily(key) === 'ice'
  const distance = 1 + (269 - y * 3.1) / 220
  const depth = 1 + (distance - 1) * t
  const travel = t * distance / depth
  const lift = (shot ? 190 : 44) * t * (1 - t) / depth
  const ground = 269 + (y * 3.1 - 269) * travel
  return { x: 270 + (x * 5 - 270) * travel, y: ground - lift, ground, r: 9 / depth }
}

function Flight({ id }: { id: string }) {
  const t = useFlight()
  const ball = trajectory(id, t)
  const awake = id.endsWith('!')
  const color = awake ? '#ffcf47' : '#baffef'
  const trail = Array.from({ length: 12 }, (_, i) => trajectory(id, Math.max(0, t - i * 0.026)))
  return <svg className="my-2 w-full rounded-xl" role="img" aria-label={awake ? '觉醒触球回放' : '触球回放'} viewBox="0 0 500 310">
    <Ground replay />
    {awake && <g stroke="#ffdd60" strokeWidth="4" opacity=".7">
      {Array.from({ length: 18 }, (_, i) =>
        <path key={i} d={'M' + i * 30 + ' 310l' + (ball.x - i * 30) * 0.32 + ' -42'} />)}
    </g>}
    <ellipse cx={ball.x} cy={ball.ground + ball.r} rx={ball.r * 1.2} ry="3" fill="#012c2a" opacity=".6" />
    {trail.map((b, i) => <circle key={i} cx={b.x} cy={b.y} fill={color} opacity={(12 - i) / 17}
      r={b.r * (awake ? 2.6 : 1.3) * (12 - i) / 12} />)}
    <circle cx={ball.x} cy={ball.y} r={ball.r} fill="white" stroke="#122538" strokeWidth="2" />
    <circle cx={ball.x} cy={ball.y} r={ball.r * 0.45} fill="#122538" />
  </svg>
}

export function DuelReplay({ moment }: { moment: KeyMoment }) {
  const id = moment.sequence?.at(-1)
  if (!id?.includes('@')) return null
  return <Flight key={id} id={id} />
}
