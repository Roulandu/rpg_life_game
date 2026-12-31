import {KeeperDeck} from './KeeperDeck'
import {FilmCue} from './StandReaction'
import {ConfirmCover,useCover,CoverTrace,ManualMark,releaseHint} from './HoldLine'
import {disguised,ReadTiming} from './KeeperRead'
import { PitchGesture } from './PitchGesture'
import {showSide} from '../../../domain'
import { ContactRing, useReadClock } from './ContactRing'
import { useState } from 'react'
import { controlWindow, saveScene, type KeyMoment } from '../../../domain'
import { Athlete } from './DuelPlayers'
import { useKit } from './ReadPlay'
import {PitchGrass} from './PitchGrass'
import {FieldBall} from './FieldBall'

type Scenario = { focus?:(slow:boolean)=>void; stop?:(v:boolean)=>void; punch?: boolean; moment: KeyMoment; id: string; awake: boolean; submit: (id: string) => void; phase: number; reduce?: boolean }

function Arena() {
  return <>
    <PitchGrass horizon={72}/>
    <path d="M25 260L126 72H374L475 260ZM74 166H426M0 81H500" stroke="#dcfff1" strokeWidth="3" fill="none"/>
    <path d="M0 118H500M0 225H500" stroke="#47bc73" strokeWidth="45" opacity=".25"/>
    <path d="M120 260V236H380V260" fill="none" stroke="white" strokeWidth="6"/>
  </>
}

function focusPoint(cross:boolean,side:number,x:number,y:number){
  return cross?'translate('+(250+side*76)+' 159)':'translate('+x+' '+y+')'
}

export function Play({ cross, side, advance, lean, clock }: { clock?: {delta:number; margin:number}; cross: boolean; side: number; advance: number; lean: number }) {
  const kit = useKit()
  const t = advance>1 ? 1+.26*(1-Math.exp(-(advance-1)*3)) : advance
  const x = cross ? 250 + side * (208 - t * 132) : 250 + side * 76 * t * t
  const y = cross ? Math.round(105 + 49 * t - Math.sin(Math.PI * t) * 93) : 91 + t * 70
  const chase = Math.min(1, t)
  return <svg viewBox="0 0 500 260" className="w-full rounded-xl" role="img" aria-label={cross ? '传中落点' : '单刀趟球'}>
    <Arena />
    {cross && <>
      <path d={'M' + (250 + side * 208) + ' 105q' + -side * 66 + ' -160 ' + -side * 132 + ' 49'} fill="none" stroke="#fffa" strokeWidth="3" strokeDasharray="8 5"/>
      <ellipse cx={250+side*76} cy="159" rx="37" ry="12" fill="#eaff5944" stroke="#eaff59" strokeWidth="3"/>
    </>}
    <Athlete pose={{ x: 250 + side * 70 * chase * chase, y: cross ? 175 + chase * 22 : 91 + chase * 57,
      color:kit.opponent,angle: side * chase * 16, stride: Math.sin(chase * 11), kick: chase * .48, rival: true, shirt: 9 }}/>
    <Athlete pose={{ x: 250 + lean * 33, y: 249, angle: lean * 13, stride: lean*.42,keeper:true,
      kick: 0, rival: false, color: kit.color, shirt: kit.number }}/>
    {cross && <path d={'M'+x+' 163V'+y} stroke="#f7ffaf" strokeDasharray="3 5" strokeWidth="2"/>}
    <ellipse cx={x} cy={cross ? 163 : y+8} rx="13" ry="4" fill="#092d35" opacity=".5"/>
    {clock && <g transform={focusPoint(cross,side,x,y)}><ContactRing {...clock}/></g>}
    <FieldBall label={cross?'传中来球':'单刀来球'} x={x} y={y} spin={side*t*456} r={10+t*3}/>
  </svg>
}

function claimLabel(punch:boolean|undefined,cross:boolean){
  return punch ? '起跳击出' : cross ? '起跳摘球' : '倒地封堵'
}

function focusClock(focus:Scenario['focus'],fixed:boolean|undefined,delta:number,margin:number,info:{verb:string;late:boolean}){
  return fixed || !focus?undefined:{focus,delta,margin,...info}
}

function chosenSide(lean:number,active:boolean,watch?:boolean){
  return active || watch ? 0 : lean
}

export function KeeperScenarios({ focus, moment, id, phase, reduce, awake, submit, punch, stop }: Scenario) {
  const [lean, set] = useState(0)
  const {watch,time,controls,real,hide,toggle,stopped:fixed} = useReadClock(phase,reduce,moment.id.includes(':craft:'),moment.id.includes(':readback:'),{study:moment.id.includes(':cinema:'),stop,locked:moment.id.includes(':livefoot:')})
  const { run, radius, timing } = controlWindow(moment, id)
  const cover=useCover({moment,id,awake,submit},{beat:time,timing,paused:fixed})
  const cross = saveScene(moment) === 'cross'
  const side = run === '左' ? -1 : 1
  const ready = Math.abs(time - timing) <= radius + 3
  const action = claimLabel(punch,cross)
  const late=disguised(moment,hide)
  function go(direction=lean) {
    if(watch || cover.active)return
    submit(id + '@' + [50 + 20 * direction,57,65,time,real?51:50].join(',') + (awake ? '!' : ''))
  }
  return <section className="my-2">
    <p className="mb-2 text-sm font-bold">{cross ? '先移向落点，等球落进黄圈时起跳。' : '先选站位，等对手把球趟离脚下再出击。'}</p>
    <FilmCue m={moment} turn={time/timing}/>
    <PitchGesture clock={focusClock(focus,fixed,time-timing,radius+3,{verb:action,late})} commit={right=>go(right?1:-1)} track={set}>
      <Play clock={late?undefined:{delta:time-timing,margin:radius+3}} cross={cross} side={showSide(moment,time/timing,side)} advance={time/timing} lean={cover.shift || lean} />
      <CoverTrace side={cover.shift}/>
    </PitchGesture>
    {!cover.active && <div aria-label="固定出手区" className="mt-2 grid grid-cols-[1fr_1.4fr_1fr] gap-1">
      <button aria-pressed={lean < 0} className="btn-secondary min-h-12 aria-pressed:bg-teal/20" onClick={() => set(-1)}>左移</button>
      <button className="min-h-12 rounded-lg bg-slate-800 text-sm font-bold text-white disabled:opacity-50"
        disabled={!lean || watch} style={!late && ready ? {background:'#dcff52', color:'#0a2035'} : undefined} onClick={()=>go()}>{action}</button>
      <button aria-pressed={lean > 0} className="btn-secondary min-h-12 aria-pressed:bg-teal/20" onClick={() => set(1)}>右移</button>
    </div>}
    <div className="flow-root min-h-14"><ReadTiming hidden={late} t={time} timing={timing} margin={radius+3} verb="出击"/></div>
    {cover.active?cover.controls:<KeeperDeck assist={cover.controls}>{controls}</KeeperDeck>}

    <ManualMark side={chosenSide(lean,cover.active,watch)} action={action} signal={releaseHint(late,time-timing,ready,action)}/>
    <ConfirmCover side={watch?lean:0} arm={side=>{cover.mark(side);toggle()}}/>
    <p className="mt-1 text-center text-xs">{late?'按来球选边，接近落点时出击。':'可随时换边，按钮亮起时出击。'}</p>
  </section>
}
