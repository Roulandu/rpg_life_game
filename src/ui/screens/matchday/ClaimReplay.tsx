import {SaveFrame} from './SaveFrame'
import { sequenceView, controlWindow, parseTouch, saveScene, type KeyMoment } from '../../../domain'
import { useKit } from './ReadPlay'
import { useFlight } from './useFlight'
import { Athlete } from './DuelPlayers'
import stands from './grandstand.webp'

function motion(t: number, incoming: number, deflection: number, success: boolean) {
  const approach = Math.min(1, t / .59)
  const out = Math.max(0, (t - .59) / .41)
  const y = 65 + 33 * approach - 52 * Math.sin(Math.PI * approach)
  const x = 250 + incoming * (221 - 121 * approach)
  const drop = success ? 69 : -82
  return { x: x - incoming * deflection * out, y: y - (drop * out + 24 * Math.sin(out * Math.PI)), approach, out }
}

export function highClaim(m: KeyMoment) {
  const id = m.sequence?.[0] ?? m.outcome?.optionId ?? ''
  return m.kind === 'save' && saveScene(m) === 'cross' && !!parseTouch(id)?.advanced && (m.sequence?.length ?? 0) < 2
}

function flightDetails(m: KeyMoment) {
  const input = m.sequence?.[0] ?? m.outcome!.optionId
  const success = sequenceView(m)?.last?.success ?? !!m.outcome?.success
  const aim = parseTouch(input)!
  const w = controlWindow(m, input.startsWith('seq:') ? input.split('@')[0] : 'kick:1:block')
  const punch = input.startsWith('punch@')
  const incoming = w.run === '左' ? -1 : 1
  const side = aim.x < 50 ? -1 : 1
  const error = aim.timing - w.timing
  return {success, incoming, side, error, w, punch}
}

export function ClaimReplay({ moment: m }: { moment: KeyMoment }) {
  const kit = useKit()
  const t = useFlight()
  const {success, incoming, side, error, w, punch} = flightDetails(m)
  const ball = motion(t, incoming, success ? 251 : 31, success)
  const dx = 250 + side * 100 * ball.approach
  const jump = Math.sin(Math.PI * Math.max(0, Math.min(1, (t - .23 - error / 280) / .72)))
  if (success && !punch && ball.out > 0) {
    ball.x = dx
    ball.y = 148 - jump * 51
  }
  const label = punch ? '双拳击出' : '高空出击'
  return <section className="my-2">
    <svg viewBox="0 0 500 240" className="w-full rounded-xl" role="img" aria-label={label + ' · 起跳位置与解围轨迹'}>
      <rect width="500" height="240" fill="#167654"/>
      <image width="500" height="87" href={stands} preserveAspectRatio="xMidYMid slice"/>
      <path d="M0 185H500M56 156V52H444V156M0 228L52 156H448L500 228" fill="none" stroke="#eafff4" strokeWidth="5"/>
      <ellipse cx={dx} cy="201" rx="35" ry="9" fill="#002338" opacity=".55" />
      <Athlete pose={{ x: dx, y: 201 - jump * 54, angle: side * jump * 8, stride: jump,
        kick: 0, shirt: kit.number, color: kit.color, rival: false }}/>
      {[-1,1].map(d => <g key={d} transform={'translate(' + dx + ' ' + (201 - jump * 54) + ')'}>
        <path d={'M' + (d * 10) + ' -35l' + (d * 4) + ' ' + (-13 * jump)} stroke={kit.color} strokeWidth="9"/>
        <rect x={d * 14 - 7} y={-46 - 13 * jump} width="15" height="18" rx="4" fill="white" stroke="#08203b" strokeWidth="2"/>
      </g>)}
      <path d={'M' + (250+incoming*221) + ' 65Q' + (250+incoming*160) + ' -18 ' + (250+incoming*100) + ' 98'}
        stroke="#fff8" strokeDasharray="6 6" strokeWidth="3" fill="none"/>
      {punch && ball.out > 0 && <path d={'M' + (250+incoming*100) + ' 98L' + ball.x + ' ' + ball.y} stroke="#dcff57" strokeWidth="5"/>}
      <circle cx={ball.x} cy={ball.y} r="12" fill="white" stroke="#041829" strokeWidth="3"/>
      <circle cx={ball.x} cy={ball.y} r="5" fill="#041829"/>
    </svg>
    <p className="mt-1 text-sm font-bold">{label} · {w.run}侧传中 · {side < 0 ? '左移' : '右移'} · {jumpNote(error, w.radius)}</p>
    {!success && <SaveFrame moment={m} input={m.sequence?.[0]??m.outcome!.optionId}/>}
  </section>
}

function jumpNote(error: number, radius: number) {
  if (Math.abs(error) <= radius + 3) return '起跳正好'
  return error < 0 ? '起跳早了' : '起跳晚了'
}
