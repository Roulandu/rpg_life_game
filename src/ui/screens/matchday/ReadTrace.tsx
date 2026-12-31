import {SaveFrame} from './SaveFrame'
import {LastTackle} from './LastTackle'
import {rebound,SecondDive} from './SecondDive'
import {TrialContact} from './TrialContact'
import {FootCue} from './FootCue'
import { blockedForCorner,timedDefense,saveScene, controlWindow, parseTouch, sequenceView, type KeyMoment } from '../../../domain'
import { KeeperImpact } from './KeeperImpact'
import { useFlight } from './useFlight'
import { useKit } from './ReadPlay'

function defensive(m:KeyMoment,id:string){
  return ['save', 'duel'].includes(m.kind) || timedDefense(m,id.split('@')[0])
}

export function readAttempt(m: KeyMoment, input: string) {
  const id = m.sequence?.at(-1) ?? input
  if(!defensive(m,id))return
  const aim = parseTouch(id)
  if (!aim?.advanced) return
  const timing = controlWindow(m, id.split('@')[0])
  const error = aim.timing - timing.timing
  const margin = timing.radius + 3
  const actual = aim.x < 50 ? '左' : '右'
  const success = sequenceView(m)?.last?.success ?? m.outcome?.success
  if (success === undefined) return
  return { timing, actual, success, margin, error, aim }
}

type Attempt = NonNullable<ReturnType<typeof readAttempt>>

function correction(a: Attempt, keeper: boolean) {
  if (a.success) return keeper ? '封住了射门角度。' : '截住了对方的去路。'
  if (a.actual !== a.timing.run) return '下次看支撑脚，先守' + a.timing.run + '侧。'
  if (a.error < -a.margin) return '方向对了。看球离开对手脚下再动。'
  if (a.error > a.margin) return '方向对了。对手摆腿时就要启动。'
  return '方向和时机都对了，对手又做了一次变向。'
}

function lesson(m: KeyMoment, a: Attempt, keeper: boolean) {
  if (saveScene(m) !== 'rush' || (m.sequence?.length ?? 0) > 1) return correction(a,keeper)
  if (a.success) return '对手趟球离脚时，你封住了角度。'
  if (a.actual !== a.timing.run) return '盯住趟球方向，先移向' + a.timing.run + '侧，再倒地封堵。'
  return a.error < 0 ? '等对手趟球离脚，再倒地封堵。' : '趟球已经离脚。下次按钮一亮就倒地封堵。'
}

function review(m:KeyMoment,input:string,a:Attempt,keeper:boolean) {
  if(blockedForCorner(m,input))return '脚尖挡出 · 对方角球。'
  return lesson(m,a,keeper)
}

function TraceMap({ attempt: a, keeper }: { attempt: Attempt; keeper: boolean }) {
  const kit = useKit()
  const time = useFlight()
  const t = Math.min(1, time * 1.45)
  const after = Math.max(0, time * 1.45 - 1) / .45
  const ball = a.timing.run === '左' ? 85 : 335
  const reach = a.actual === '左' ? 85 : 335
  const miss = a.success ? 0 : after
  const end = 210 + (ball - 210) * t + (ball < 210 ? -36 : 36) * miss
  const move = Math.min(1, Math.max(0, t * 1.3 - a.error / 48))
  return <svg viewBox="0 0 420 150" className="w-full" role="img" aria-label="来球轨迹与我的移动路线">
    <rect width="420" height="150" fill="#0a403b" />
    <path d="M52 142L100 8H320L368 142ZM0 116H420M70 80H350" stroke="#629788" fill="none"/>
    <path d="M46 143V124H374V143" fill="none" stroke="white" strokeWidth="4" />
    <path d={'M210 119Q' + reach + ' 145 ' + reach + ' 78'} fill="none" stroke="#38d9ff" strokeWidth="5" strokeDasharray="9 5"/>
    <path d={'M210 10Q' + ball + ' 36 ' + ball + ' 78L' + (a.success ? ball : ball + (ball < 210 ? -36 : 36)) + ' ' + (a.success ? 78 : 138)}
      fill="none" stroke="#dafa4e" strokeWidth="4" />
    <g transform={'translate(' + ((210 - reach) * (1 - move)) + ' ' + (41 * (1 - move)) + ')'}>
    <circle cx={reach} cy="78" r="17" fill="#1462b1" stroke="#5eefff" strokeWidth="2" />
    <text x={reach} y="84" textAnchor="middle" fontSize="17" fontWeight="bold" fill="white">{kit.number}</text></g>
    <circle cx={end} cy={10 + (a.success ? 46 : 68) * t + miss * 60} r="8" stroke="#031e37" strokeWidth="2" fill="white" />
    <text x="210" y="100" fontSize="16" fontWeight="bold" textAnchor="middle" fill="white">{keeper ? '门线' : '禁区'}</text>
  </svg>
}

function defensiveFilm(m:KeyMoment,id:string,a:Attempt,keeper:boolean){
  const shot={left:a.timing.run==='左',diveLeft:a.actual==='左',success:a.success,error:a.error}
  if(keeper && rebound(m,id))return <SecondDive {...shot} m={m}/>
  if(keeper){
    const loose=m.id.includes(':onframe:') && !a.success && m.sequence?.length===1
    return <KeeperImpact {...shot} loose={loose} pair={id.startsWith('seq:1:link')}/>
  }
  if(m.id.startsWith('km:defense:track:line:'))return <LastTackle {...shot} corner={blockedForCorner(m,id)}/>
  return <TraceMap attempt={a} keeper={keeper}/>
}

export function ReadTrace({ moment, input }: { moment: KeyMoment; input: string }) {
  const a = readAttempt(moment, input)
  if (!a) return null
  const keeper = moment.duel?.field?.role === 'GK'
  const timing = a.error < -a.margin ? '过早' : a.error > a.margin ? '过晚' : '正好'
  const value = Math.abs(a.error)
  return <section className="my-2 overflow-hidden rounded-xl bg-slate-950 text-sm text-white" aria-label="防守复盘">
    <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-bold">
      <span className="text-lime-300">来球 · {a.timing.run}侧</span>
      <span className="text-cyan-300">第 {moment.sequence?.length || 1} 步 · {keeper ? '扑向' : '封住'}{a.actual}侧</span>
      <span>出击{timing}</span>
    </div>
    {defensiveFilm(moment,input,a,keeper)}
    <div className="p-3">
      <FootCue time={a.aim.timing} target={a.timing.timing} margin={a.margin}/>
      {keeper && !a.success && <SaveFrame moment={moment} input={input}/>}
      <TrialContact moment={moment} gap={a.error} limit={a.margin}/>
      <p>{review(moment,input,a,keeper)}{value > a.margin && '偏差 ' + value + ' 格。'}</p>
    </div>
  </section>
}
