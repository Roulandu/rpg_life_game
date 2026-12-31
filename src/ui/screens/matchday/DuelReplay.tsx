import { useEffect, useState } from 'react'
import { parseTouch, sequenceView, actionFamily, type KeyMoment } from '../../../domain'
import { Ground } from './DuelPitch'

function useFlight() {
  const [time, setTime] = useState(1)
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

// 输入坐标是草皮上的投影，飞行中单独计算离地高度和纵深缩放。
function trajectory(id: string, t: number) {
  const key = id.split('@')[0]
  const { x, y, curve = 50, power = 75 } = parseTouch(id)!
  const shot = actionFamily(key) === 'ice'
  const distance = 1 + (269 - y * 3.1) / 220
  const depth = 1 + (distance - 1) * t
  const travel = t * distance / depth
  const lift = (shot ? power * 2.5 : 44) * t * (1 - t) / depth
  const ground = 269 + (y * 3.1 - 269) * travel
  return { x: 270 + (x * 5 - 270) * travel + (curve - 50) * 4 * t * (1 - t), y: ground - lift, ground, r: 9 / depth }
}

function Flight({ id, success, awake }: { id: string; success: boolean; awake: boolean }) {
  const time = useFlight()
  const [hidden, hide] = useState(false)
  if (hidden) return null
  const t = time * time * (3 - 2 * time)
  const special = /:arc@|:master/.test(id)
  const zoom = 1 + Math.sin(t * Math.PI) * (awake || special ? 0.35 : 0.12)
  const end = trajectory(id, 1)
  const ball = trajectory(id, t)
  const color = awake ? '#ffcf47' : '#baffef'
  const trail = Array.from({ length: 12 }, (_, i) => trajectory(id, Math.max(0, t - i * 0.026)))
  return <div><svg className="my-2 w-full rounded-xl" role="img" aria-label={awake ? '觉醒触球回放' : '触球回放'} viewBox="0 0 500 310">
    <g transform={'translate(' + 250 * (1 - zoom) + ' ' + ball.y * (1 - zoom) + ') scale(' + zoom + ')'}>
    <Ground motion={{ id, success, t, x: end.x, y: end.y }} />
    {(awake || special) && <g stroke="#ffdd60" strokeWidth="4" opacity=".7">
      {Array.from({ length: 18 }, (_, i) =>
        <path key={i} d={'M' + i * 30 + ' 310l' + (ball.x - i * 30) * 0.32 + ' -42'} />)}
    </g>}
    <ellipse cx={ball.x} cy={ball.ground + ball.r} rx={ball.r * 1.2} ry="3" fill="#012c2a" opacity=".6" />
    {trail.map((b, i) => <circle key={i} cx={b.x} cy={b.y} fill={color} opacity={(12 - i) / 17}
      r={b.r * (awake ? 2.6 : 1.3) * (12 - i) / 12} />)}
    <circle cx={ball.x} cy={ball.y} r={ball.r} fill="white" stroke="#122538" strokeWidth="2" />
    <circle cx={ball.x} cy={ball.y} r={ball.r * 0.45} fill="#122538" />
    </g>
    {(awake || special) && <g opacity={1 - t}>
      <path d="M0 17L386 6L343 62L0 72Z" fill="#101b30" />
      <text x="22" y="51" fontSize="28" fontWeight="900" fontStyle="italic" fill="#fff060">
        {special ? '绝技' : '觉醒'} · {success ? '撕开防线' : '遭遇反制'}
      </text>
    </g>}
  </svg>
  <button className="btn-ghost min-h-11" onClick={() => hide(true)}>跳过回放</button></div>
}

export function DuelReplay({ moment }: { moment: KeyMoment }) {
  const id = moment.sequence?.at(-1)
  if (!id?.includes('@')) return null
  const last = sequenceView(moment)?.last
  if (!last) return null
  return <Flight key={id} id={id} success={last.success} awake={last.option.labelZh.includes('觉醒 ·')} />
}
