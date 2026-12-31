import { useKit } from './ReadPlay'
import { actionFamily } from '../../../domain'

export type Motion = { t: number; x: number; y: number; id: string; success: boolean }
type Pose = { color?: string;  x: number; y: number; shirt: number; angle: number; stride: number; kick: number; rival: boolean }

function leg(side: number, pose: Pose) {
  const swing = pose.stride * side
  const knee = swing * 7 + 2 + (side > 0 ? pose.kick * 8 : 0)
  const foot = swing * 13 - 3 + (side > 0 ? pose.kick * 15 : 0)
  const lift = Math.abs(swing) * 5 + (side > 0 ? pose.kick * 14 : 0)
  return <g strokeLinecap="round" fill="none">
    <path d={'M' + side * 5 + ' -23L' + knee + ' -13L' + foot + ' ' + (-2 - lift)} stroke="#142239" strokeWidth="8" />
    <path d={'M' + knee + ' -12L' + foot + ' ' + (-2 - lift)} stroke="#d7eff3" strokeWidth="5" />
    <path d={'M' + foot + ' ' + (-2 - lift) + 'l6 1'} stroke="#fff464" strokeWidth="5" />
  </g>
}

export function Athlete({ pose: p }: { pose: Pose }) {
  const kit = p.rival ? '#ff5959' : p.color ?? '#33ddeb'
  const stretch = Math.abs(p.angle) / 3
  const scale = 0.38 + p.y / 260
  return <g transform={'translate(' + p.x + ' ' + p.y + ') scale(' + scale + ')'}>
    <ellipse rx="17" ry="4" fill="#062425" opacity=".54" />
    <g transform={'rotate(' + p.angle + ' 0 -10)'}>
      {leg(-1, p)}{leg(1, p)}
      <g transform={'rotate(' + (p.stride * 6 + p.kick * 12) + ' 0 -22)'}>
        {[-1, 1].map(side => <path key={side}
          d={'M' + side * 9 + ' -39l' + (side * 9 - p.stride * 6) + ' 9l' + side * 7 + ' ' + (-4 - stretch)}
          fill="none" stroke="#f2b080" strokeWidth="6" strokeLinecap="round" />)}
        <path d="M-12-22L-10-35L-18-31L-22-38L-9-46L6-46L18-39L15-31L10-33L9-22Z"
          fill={kit} stroke="#102938" strokeWidth="1.6" />
        <path d="M-8-45L3-24H9L-2-45Z" fill="white" opacity=".32" />
        <circle cx="-2" cy="-52" r="8" fill="#e6a47a" />
        <path d="M-12-54L-9-63L-6-61L-1-66L0-62L10-63L6-51L1-48L-8-50Z" fill="#12263a" />
        <text x="0" y="-28" fill="#06213a" fontSize="14" fontWeight="900" textAnchor="middle">{p.shirt}</text>
      </g>
    </g>
  </g>
}

function run(m: Motion, shirt: number) {
  const family = actionFamily(m.id.split('@')[0])
  const t = m.t
  const dir = m.x < 250 ? -1 : 1
  const lunge = Math.min(1, Math.max(0, (t - 0.32) * 1.7))
  const dive = family === 'ice' ? lunge : 0
  const chase = family === 'burst' || family === 'shield' ? t : 0
  const stop = m.success ? 0.47 : 0.94
  switch (shirt) {
    case 1: return [dir * dive * 58 * stop, -dive * 9, dir * dive * 64]
    case 11: case 9: return support(m, shirt)
    case 4: return [-t * 34, t * 18, 5]
    case 5: return [(m.x - 225) * stop * t, (m.y - 181) * stop * t, dir * lunge * 31]
    default: return [(m.x - 249) * chase * 0.85, (m.y - 273) * chase * 0.85, family === 'shield' ? dir * t * 42 : 0]
  }
}

const positions = [[250, 82, 1], [139, 118, 11], [343, 151, 4], [225, 181, 5], [410, 211, 9], [249, 273, 10]]

export function Players({ motion, press, penalty }: { motion?: Motion; press?: boolean; penalty?: boolean }) {
  const kit = useKit()
  const lineup = penalty ? [positions[0], positions[5]] : positions
  const players = lineup.map(([x, y, shirt]) => {
    const [dx, dy, angle] = motion ? run(motion, shirt) : [0, 0, 0]
    const t = motion?.t ?? 0
    const stride = Math.sin(t * Math.PI * (shirt === 10 ? 3 : 5))
    const kick = shirt === 10 ? Math.sin(Math.min(1, t * 2.2) * Math.PI) : 0
    const number = shirtNumber(kit, shirt)
    const shift = press && shirt === 4 ? -55 : 0
    return { x: x + dx + shift, y: y + dy, angle, stride, kick, shirt: number, slot: shirt, color: kit.color, rival: shirt === 1 || shirt === 4 || shirt === 5 }
  })
  return players.sort((a, b) => a.y - b.y).map(pose =>
    <g key={pose.slot} className={motion ? '' : runClass(pose.slot)}><Athlete pose={pose} /></g>)
}

function shirtNumber(kit: ReturnType<typeof useKit>, slot: number) {
  if (slot === 10) return kit.number
  if (slot === 11) return kit.mate ?? 11
  return slot
}

function runClass(slot: number) {
  if (slot === 11) return 'runner-left'
  if (slot === 9) return 'runner-right'
  return slot === 5 || slot === 4 ? 'read-pressure' : ''
}

function support(m: Motion, shirt: number) {
  const { x, y, t } = m
  const pass = actionFamily(m.id.split('@')[0]) === 'vision'
  const follow = m.success ? t : t * .62
  if (shirt === 11) return pass && x < 250 ? [(x - 139) * follow, (y - 118) * follow, 8] : [t * 40, -t * 24, 0]
  return pass && x >= 250 ? [(x - 410) * follow, (y - 211) * follow, -8] : [-t * 49, -t * 59, -5]
}
