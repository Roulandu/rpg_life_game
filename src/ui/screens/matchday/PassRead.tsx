import {Crossing,runnerPosition} from './RunnerSwitch'
import {PassCancel,backAtFeet} from './PassCancel'
import {LinkCall} from './LinkCall'
import {movePass,PassWindow,laneHint,targetHint,type Held} from './PassWindow'
import {FieldBall} from './FieldBall'
import {ReceiverLabel,ArcPath,route,useBend} from './CurvePass'
import { useState, type PointerEvent } from 'react'
import { ShotFinish,useReceiver } from './ShotFinish'
import { passBend,sequenceView, finalBall, passLane, parseTouch, type KeyMoment } from '../../../domain'
import { useKit } from './ReadPlay'
import { useWindup } from './KeeperRead'
import { useFlight } from './useFlight'
import { Athlete } from './PlayerFigure'
import { PitchGrass } from './PitchGrass'

type Action = { moment: KeyMoment; id: string }
type Scene = Action & { arc?:number; beat: number; t?: number; aim?: number; guide?:boolean }
const green = '#e1ff5b'
const red = '#ff624f'

type Run={side:number;blocked:boolean;progress:number;guide:boolean;read:ReturnType<typeof passLane>;time:number}
function Runner({ side, blocked, progress,guide,read,time }:Run) {
  const player=useReceiver((side>0)!==read.swapped)
  const kit = useKit()
  const {x,y}=runnerPosition(side,progress,read,time)
  const color = guide ? blocked ? red : green : '#d9f4ff'
  return <g aria-label={side<0?'左路接应':'右路接应'}>
    <path d={'M250 265L' + x + ' ' + y} stroke={color} strokeDasharray="8 6" strokeWidth="5" opacity=".95"/>
    <ellipse cx={x} cy={y} rx="35" ry="11" fill={color} fillOpacity=".26" stroke={color} strokeWidth="3"/>
    <Athlete pose={{x,y,angle:side*7,stride:Math.sin(progress*17),kick:0,shirt:player?.number??(side<0 ? kit.mate ?? 11 : 8),color:kit.color,rival:false}}/>
    <g transform={'translate(' + (x + side * 62) + ' ' + (y - 24) + ')'}>
      <rect x="-28" y="-14" width="56" height="27" rx="4" fill="#071c31" stroke={color} strokeWidth="2"/>
      <text y="6" textAnchor="middle" fontSize="17" fontWeight="bold" fill={color}>{guide ? (blocked ? '封锁' : '空当') : side<0?'左翼':'右翼'}</text>
    </g>
  </g>
}

function Scene({ moment, id, beat, t, aim,guide=false,arc=0 }: Scene) {
  const kit = useKit()
  const read = passLane(moment,id,beat)
  const progress = beat / 100
  const path=pathTo({moment,id,aim,arc,beat},read,progress)
  const {x,caught,end,reach,bend}=path
  const time=Math.min(t??0,bend?.stop??1)
  const marker = 250 + 79 * (read.move * (1-time) + read.side * time)
  return <>
    <PitchGrass/>
    <path d="M0 70H500M58 70L0 143H500L442 70M196 143Q250 185 304 143" fill="none" stroke="white" strokeWidth="2"/>
    <Crossing read={read}/>
    {[-1,1].map(side => <Runner read={read} time={time} guide={guide || t!=null} key={side} side={side} blocked={read.closes || side === read.side} progress={progress}/>)}
    <path d={'M250 158Q' + marker + ' 157 ' + marker + ' 186'} stroke={red} strokeWidth="6" fill="none"/>
    {read.pair && <g aria-label="第二名后卫补位">
      <Athlete pose={{x:250-read.side*(read.closes?79:165),y:186,angle:-read.side*14,stride:Math.sin(progress*18),kick:0,shirt:4,color:kit.opponent,rival:true}}/>
    </g>}
    <Shadow read={read} marker={marker} progress={progress} time={time}/>
    <Athlete pose={{x:marker,y:186,angle:read.side*14,stride:Math.cos(progress*18),kick:caught ? time : 0,shirt:5,color:kit.opponent,rival:true}}/>
    <Athlete pose={{x:250,y:283,angle:-6,stride:.45,kick:Math.sin(time*Math.PI),shirt:kit.number,color:kit.color,rival:false}}/>
    <ArcPath arc={bend} y={reach}/>
    {!!x && !bend && <path d={'M250 265L'+end+' '+reach} stroke="white" strokeWidth="3" strokeDasharray="4 7" fill="none"/>}
    <FieldBall x={250+(end-250)*time+path.shift(time)} y={265+(reach-265)*time-22*Math.sin(time*Math.PI)} spin={time*610} r={11-3*time}/>
  </>
}

function aimAt(e: PointerEvent<SVGSVGElement>) {
  const box = e.currentTarget.getBoundingClientRect()
  return (e.clientX - box.left) / box.width < .5 ? 24 : 76
}

type Props = Action & { awake: boolean; submit: (id:string) => void }
function useReadLane(moment:KeyMoment,held?:number) {
  const [help,show]=useState(!moment.id.includes(':cinema:'))
  const [locked,lock]=useState<number>()
  const [manual,set]=useState(65)
  const {phase,reduce}=useWindup(35,locked!=null || held!=null)
  const beat=locked??held??(reduce?manual:phase)
  const controls=<><button type="button" aria-pressed={locked !== undefined} className="btn-ghost min-h-11 w-full"
      onClick={()=>lock(locked === undefined ? beat : undefined)}>{locked === undefined ? '定格观察' : '已定格 · 继续跑动'}</button>
    {locked!=null && !help && <button className="btn-ghost min-h-11 w-full" onClick={()=>show(true)}>辅助看线</button>}</>
  return {beat,controls,manual,set,reduce,lock,fixed:locked!=null,guide:!!reduce || help && locked!=null}
}

export function PassRead({ moment, id, awake, submit }: Props) {
  const bend=useBend(moment)
  const [held, hold] = useState<Held>()
  const {beat,controls,manual,set,reduce,guide,fixed,lock}=useReadLane(moment,held?.beat)
  const lane=passLane(moment,id,beat)
  function release(x:number,detail:number){
    if(!detail)send(x)
    else if(held && !held.cancel)send(held.x)
    hold(undefined)
  }
  function send(x:number) { submit(id+'@'+[x,42,58,beat,bend.curve(x)].join(',')+(awake?'!':'')) }
  return <section className="my-2">
    <p aria-label="传球前读防线" className="mb-2 min-h-10 text-sm font-bold">{targetHint(held,lane)}</p>
    <PassWindow held={held} lane={lane} beat={beat} fixed={fixed || !!held}/>
    <svg viewBox="0 0 500 310" role="img" aria-label="观察封堵与接应" className="w-full touch-none rounded-xl"
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);bend.start(e);hold({beat,x:aimAt(e),pitch:true,cancel:backAtFeet(e)})}}
      onPointerMove={e=>{if(e.buttons){bend.move(e);hold({beat,x:aimAt(e),pitch:true,cancel:backAtFeet(e)})}}}
      onPointerCancel={()=>hold(undefined)}
      onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId) && !backAtFeet(e))send(aimAt(e));hold(undefined)}}>
      <Scene moment={moment} id={id} beat={beat} guide={guide || !!held} arc={bend.arc} aim={held && held.x*5}/>
      <LinkCall stop={()=>lock(beat)} moment={moment} lane={lane} fixed={fixed || !!held}/>
      {held?.pitch && <PassCancel active={held.cancel}/>}
    </svg>
    {reduce && <input type="range" aria-label="观察跑位" value={manual} className="w-full" onChange={e=>set(+e.target.value)}/>}
    {controls}{bend.controls}
    <div className="mt-2 grid grid-cols-2 gap-2">{[24,76].map(x=>
      <button aria-label={x===24?'送向左路':'送向右路'} className="btn-secondary touch-none select-none flex-col min-h-12 min-w-0" key={x} onPointerDown={e=>{e.currentTarget.setPointerCapture?.(e.pointerId);hold({beat,x})}}
        onPointerMove={e=>{if(held && e.buttons)hold(movePass(e,beat))}}
        onPointerCancel={()=>hold(undefined)} onClick={e=>release(x,e.detail)}><span>送向{x===24?'左':'右'}路</span><ReceiverLabel right={x>50} swapped={lane.swapped}/><small className="font-bold">{laneHint(lane,x,held,bend.arc)}</small></button>)}</div>
  </section>
}

export function PassReplay({ moment, id }: Action) {
  const t = useFlight()
  const last=sequenceView(moment)?.last
  const finished=last?.success && finalBall(moment,id)
  const beat = parseTouch(id)!.timing
  const d = passLane(moment,id,beat)
  if (finished && t>=.48) return <ShotFinish swapped={d.swapped} wing={moment.id.includes(':wing:')} id={id} goal={!!last.option.assistOnSuccess} time={(t-.48)/.52}/>
  const bend=passBend(moment,parseTouch(id)!,d.side)
  return <figure className="my-2 overflow-hidden rounded-xl bg-slate-950">
    <svg role="img" aria-label="传球复盘 · 封堵与空当" viewBox="0 0 500 310" className="w-full">
      <Scene moment={moment} id={id} beat={beat} t={finished?t/.48:t}/>
    </svg>
    <figcaption className="p-2 text-center text-sm font-bold text-lime-200">{d.closes?'第二名后卫赶到，两侧都封住了':bend?.hint??'中卫封住'+d.blocked+'路，'+d.open+'路有空当'}</figcaption>
  </figure>
}

function intercepted(read:ReturnType<typeof passLane>,side:number,bend:ReturnType<typeof route>) {
  if(read.closes)return true
  return bend?!bend.bend.success&&!bend.bend.out:side===read.side
}

function flightInput({moment,id,aim,arc}:Scene,read:ReturnType<typeof passLane>) {
  const input = parseTouch(id)
  const x = input ? input.x * 5 : aim
  const side=x && x < 250 ? -1 : 1
  const curve=input?.curve??(50+side*(arc??0))
  const bend=x && !read.closes ? route(moment,x/5,curve,read.side) : undefined
  return {x,side,bend}
}

function pathTo(scene:Scene,read:ReturnType<typeof passLane>,progress:number) {
  const {x,side,bend}=flightInput(scene,read)
  const caught=x && intercepted(read,side,bend)
  const end = caught ? 250 + side * 79 : x ?? 250
  const reach = caught ? 186 : 150 - 37 * progress
  const shift=bend && !caught?bend.shift:()=>0
  return {x,caught,end,reach,bend,shift}
}

function Shadow({read,marker,progress,time}:{read:Run['read'];marker:number;progress:number;time:number}){
  const {mark}=read
  const {x,y}=runnerPosition(mark,progress,read,time)
  if(!mark)return null
  return <g aria-label="贴防上场进球队员" data-side={mark===1?'R':'L'}>
      <path d={'M'+marker+' 178L'+x+' '+y}
        stroke="#ff7252" strokeWidth="6" strokeDasharray="7 4"/>
    </g>
}
