import { useKit } from './ReadPlay'
import { actionFamily } from '../../../domain'

export type Motion = { t: number; x: number; y: number; id: string; success: boolean }
import { Athlete } from './PlayerFigure'
export { Athlete } from './PlayerFigure'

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
    return { x: x + dx + shift, y: y + dy, angle, stride, kick, shirt: number, slot: shirt, color: uniform(kit, shirt), keeper: shirt === 1, rival: shirt === 1 || shirt === 4 || shirt === 5 }
  })
  return players.sort((a, b) => a.y - b.y).map(pose =>
    <g key={pose.slot} className={motion ? '' : runClass(pose.slot)}><Athlete pose={pose} /></g>)
}

function uniform(kit: ReturnType<typeof useKit>, slot: number) {
  if (slot === 1) return '#ff7d16'
  if (slot === 4 || slot === 5) return kit.opponent
  return kit.color
}

function shirtNumber(kit: ReturnType<typeof useKit>, slot: number) {
  if (slot === 10) return kit.number
  if (slot === 9) return kit.second ?? 9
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
