import { positionGroup, type PitchFrame, type PitchPlayer } from '../../../domain'

// Horizontal and vertical gaps are measured on a foreshortened 105 × 68 pitch.
function clearLane(point: PitchPlayer, placed: PitchPlayer[]) {
  return placed.every(p => {
    const tracked = point.isUser || p.isUser || p.hasBall
    return Math.abs(point.x - p.x) >= (tracked ? 0.078 : 0.054)
      || Math.abs(point.y - p.y) >= (tracked ? 0.154 : 0.084)
  })
}

function openSpot(player: PitchPlayer, placed: PitchPlayer[]) {
  if (clearLane(player, placed)) return player
  for (let trial = 0; trial < 96; trial++) {
    const radius = 0.055 * (1 + Math.floor(trial / 12))
    const angle = trial * Math.PI / 6
    const x = player.x + radius * Math.cos(angle) * (player.x > 0.5 ? -1 : 1)
    const y = player.y + radius * Math.sin(angle) / 0.55
    if (x < 0.018 || x > 0.982 || y < 0.045 || y > 0.955) continue
    if (clearLane({ ...player, x, y }, placed)) return { ...player, x, y }
  }
  return player
}

function priority(p: PitchPlayer) {
  if (p.hasBall) return 3
  if (p.position === 'GK') return 2
  return Number(p.isUser)
}

// The domain clamps all three defensive lines at the near post under pressure.
// Fan out the far-side cover in display space while keeping the first challenge.
function depthOf(player: PitchPlayer, carrier?: PitchPlayer) {
  if (!carrier || player.side === carrier.side || player.position === 'GK') return player
  if (Math.hypot(player.x - carrier.x, player.y - carrier.y) < .075) return player
  const away = player.side === 'away'
  const depth = away ? 1 - player.x : player.x
  const group = positionGroup(player.position)
  const minimum = group === 'FWD' ? .34 : group === 'MID' ? .245 : .105
  if (depth >= minimum) return player
  const adjusted = depth + (minimum - depth) * .83
  return { ...player, x: away ? 1 - adjusted : adjusted, y: .5 + (player.y - .5) * 1.18 }
}

export function stagePlayers(players: PitchPlayer[]) {
  const cast: PitchPlayer[] = []
  const carrier = players.find(p => p.hasBall)
  for (const player of [...players].sort((a, b) => priority(b) - priority(a))) {
    cast.push(openSpot(depthOf(player, carrier), cast))
  }
  return cast
}

export function flightOf(frame: PitchFrame) {
  const end = frame.goalSide ? { x: frame.goalSide === 'home' ? 1 : 0, y: 0.5 } : frame.ball
  const start = frame.passPath[0]
  if (!start) return { end, path: [], height: 0 }
  const distance = Math.hypot((end.x - start.x) * 105, (end.y - start.y) * 68)
  // Integrate the vertical component of a symmetric flight at 9.81 m/s².
  // One match minute compresses the flight. Preserve the shape, not wall-clock time.
  const duration = Math.min(1.85, distance / 22)
  const height = 9.81 * duration ** 2 / 8
  const path = [start, { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 - height / 34 }, end]
  return { end, path, height }
}
