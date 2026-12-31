import {FrameLabel,useStrikeFrame} from './FirstTime'
import {ChipRead,chipShot} from './ChipRead'
import {ShotTrigger,Practice} from './ShotPractice'
import {LiveInterval} from './LiveInterval'
import {reboundGuard} from '../../../domain'
import {Athlete} from './PlayerFigure'
import {useKit} from './ReadPlay'
import {Keeper} from './DiveKeeper'
import {impact,ShotImpact,shotTrail} from './ShotImpact'
import {useQuickStrike,Crosshair} from './QuickStrike'
import {presetPower,useShotAim} from './ShootConfirm'
import {FeintShot} from './FeintShot'
import { useState } from 'react'
import {ShotDial} from './ShotDial'
import { StrikeTime, Charge, FlightZones, techniqueCue, zoneName } from './PowerShot'
import { strikeStyle, keeperPose, parseTouch, type KeyMoment } from '../../../domain'
import { useWindup } from './KeeperRead'
import { useFlight } from './useFlight'
import stands from './grandstand.webp'

function Sweep({m,id,beat}:{m:KeyMoment;id:string;beat:number}) {
  const kit=useKit()
  const side=reboundGuard(m,id)
  if(!side)return null
  const t=Math.min(1,beat/55)
  return <g aria-label="中卫封第二点">
    <Athlete pose={{x:250+side*(250-92*t),y:174-t*18,angle:-side*18,stride:Math.sin(t*14),kick:0,shirt:5,color:kit.opponent,rival:true}}/>
    <path d={'M'+(250+side*202)+' 170h'+(-side*85*t)} fill="none" stroke="#ff784f" strokeWidth="5"/>
  </g>
}

function Goal() {
  return <>
    <rect width="500" height="280" fill="#09223e"/>
    <image width="500" height="151" href={stands} preserveAspectRatio="xMidYMid slice"/>
    <path fill="#118355" d="M0 136H500V280H0Z"/>
    <path fill="#54ad74" d="M44 136H103L58 280H0ZM210 136H290L304 280H197ZM395 136H451L500 280H438Z" opacity=".46"/>
    <path d="M0 162H500M65 162L0 213M435 162L500 213" fill="none" stroke="white" strokeWidth="3"/>
    <path d="M36 157V34H464V157" fill="#13274677" stroke="white" strokeWidth="7"/>
    <g stroke="#edffff" strokeWidth="1.2" opacity=".58">
      {Array.from({length: 23}, (_, i) => <path key={i} d={'M' + (40 + i * 19) + ' 37v118'}/>)}
      {Array.from({length: 6}, (_, i) => <path key={i} d={'M40 ' + (43 + i * 20) + 'h420'}/>)}
    </g>
    <path d="M40 35H460" stroke="#b8e3e9" strokeWidth="2"/>
  </>
}

type Target = {x: number; y: number}
function Ball({ x, y, r }: Target & {r: number}) {
  return <g transform={'translate(' + x + ' ' + y + ') scale(' + r + ')'}>
    <circle r="22" fill="white" stroke="#071c2d" strokeWidth="3"/>
    <path d="M0 -12L11 -4L7 8H-7L-11 -4ZM-18 -10L-11 -5L-17 7L-22 4ZM19 -10L11 -5L17 7L22 4ZM-9 20L0 12L9 20Z" fill="#08192e"/>
  </g>
}

function xPos(x: number) { return 40 + (x - 36) * 15 }
function yPos(y: number) { return 38 + (y - 8) * 7 }

type Clip={moment: KeyMoment; id: string; success: boolean}
export function StrikeReplay(props:Clip) {
  return <Practice {...props} key={props.id} play={ShotRead} film={Footage}/>
}

function Footage({moment,id,success}:Clip) {
  const play=useFlight()
  const [frame,seek]=useState<number>()
  const t=frame==null?play:frame/100
  const aim = parseTouch(id)!
  const contact=impact(moment,id,success,t)
  const {x,y}=contact
  const side = aim.x < 46 ? '左角' : aim.x > 54 ? '右角' : '中路'
  return <figure className="overflow-hidden rounded-xl bg-slate-950 text-white">
    <figcaption className="px-2 py-2 text-xs font-bold text-lime-200">出脚瞬间 · 门将{keeperPose(moment,aim.timing,aim.curve).hint} · {side} · 力度 {aim.power}</figcaption>
    <ChipRead m={moment} id={id} beat={aim.timing} replay/>
    <StrikeTime replay style={strikeStyle(moment,id)} beat={aim.timing}/>
    <svg viewBox="0 0 500 280" role="img" aria-label="触球回放 · 门将移动和射门落点" className="w-full rounded-xl">
    <Goal />
    <Keeper m={moment} chip={chipShot(id)} time={t} catchAt={contact.catchAt} beat={aim.timing} fake={aim.curve} lob={id.includes(":lob@")} />
    <polyline aria-label="实际飞行轨迹" points={shotTrail(moment,id,contact,t)}
      stroke={success ? '#edff58' : '#ffae67'} strokeWidth="4" strokeDasharray="8 7" fill="none"/>
    <Sweep m={moment} id={id} beat={aim.timing}/>
    <ShotImpact result={contact} t={t}/>
    <Ball x={x} y={y} r={1 - contact.flight * .52} />
  </svg>
    <label className="flex items-center gap-2 px-3 text-xs text-white">
      <span>慢看球路</span>
      <input type="range" min="0" max="100" value={Math.round(t*100)} className="min-w-0 flex-1 h-11 accent-teal"
        aria-label="回看射门轨迹" onChange={e=>seek(+e.target.value)}/>
      <span className="text-lime-200">{t>=.79?contact.label:'飞行中'}</span>
    </label>
  </figure>
}

function LobDepth({advance}:{advance:number}) {
  return <div aria-label="门将出击深度" className="py-2 text-sm font-bold">
    <p>挑射吊门 · 等他离开门线，轻挑过顶</p>
    <div className="relative mt-2 h-2 bg-slate-700 rounded">
      <span className="absolute left-[40%] w-[47%] h-full bg-amber-300/60 rounded"/>
      <b className="absolute -top-1 h-4 w-1 bg-white border border-slate-400" style={{left:advance*100+'%'}}/>
    </div>
  </div>
}

function shotCue(keeper: ReturnType<typeof keeperPose>, chip: boolean) {
  if (chip) return keeper.t < .62 ? '等他倒地' : '现在出脚 · 挑中路'
  if (!keeper.t) return '等他先动'
  return '现在出脚 · 打' + (keeper.direction > 0 ? '左角' : '右角')
}

function aimGuide(staged:boolean){
  return staged?'滑得越远，力度越大。松手后还能微调。':'按住球，拖向球门后松手。也能直接选方向。'
}

function selectedX(point?:Target){return point?.x}

function aimLabel(staged:boolean){return staged?'拖动瞄准，松手调整力度':'拖动射门，松手出脚'}

type Props = { moment: KeyMoment; id: string; awake: boolean; submit: (id: string) => void }

function liveAim(m:KeyMoment){return m.id.includes(':turn:') || m.id.includes(':chase:')}

function buttonTip(duel:boolean,staged:boolean,instant:boolean){
  if(!duel)return aimGuide(staged)
  return instant?'点门框预瞄，角度键直接踢。':'点选落点，可微调后确认。'
}

function useShotClock(moment:KeyMoment,id:string){
  const [paused,pause] = useState(false)
  const { phase, reduce,focus } = useWindup(32,paused,undefined,chipShot(id))
  const [manual, adjust] = useState(50)
  const [released, freeze] = useState<number>()
  const [guided,guide]=useState(false)
  const duel=liveAim(moment) && !reduce && !guided
  const watch=duel && paused
  const beat = duel?phase:released ?? (reduce || paused ? manual : phase)
  const controls=(staged:boolean,instant:boolean)=><div className="mb-1 flex items-center gap-2">
      {!reduce && <button className="btn-ghost min-h-11 shrink-0 text-xs" onClick={()=>{guide(false);adjust(beat);pause(!paused)}}>
        {paused?'恢复实时':'定格瞄准'}</button>}
      {watch?<button className="btn-secondary min-h-11 text-xs" onClick={()=>guide(true)}>辅助瞄准</button>:reduce || paused ? <input type="range" aria-label="出脚时机" value={manual} className="min-w-0 flex-1" onChange={e=>adjust(+e.target.value)}/>
        : <span className="text-xs">{buttonTip(duel,staged,instant)}</span>}
    </div>
  return {duel,paused,reduce,watch,beat,freeze,controls,focus}
}

function distanceFor(style:ReturnType<typeof strikeStyle>,id:string){
  if(style)return Math.hypot(165,236-yPos(style.y))/500
  if(/:(panenka|lob)$/.test(id))return .31
}

function direct(duel:boolean,paused:boolean,staged:boolean,target?:Target){
  return !!(duel && !paused && staged && !target)
}

function strikeButtons(instant:boolean,trigger:{press:(t?:number)=>void;shoot:(p:Target)=>void},preview:{press:(t?:number)=>void;shoot:(p:Target)=>void}){
  const choice=instant?trigger:preview
  return {freeze:choice.press,shoot:choice.shoot}
}

function InstantHint({frame}:{frame:ReturnType<typeof useStrikeFrame>}){
  return <div className="flex items-center justify-between gap-1">
    <p className="strike-tip">{frame.direct?'点下方角度直接出脚，无需确认。':'按球慢放，划向球门松手射门。收回取消。'}</p>
    {frame.switcher}
  </div>
}

export function ShotRead({ moment, id, awake, submit }: Props) {
  const {duel,paused,reduce,watch,beat:current,freeze,controls,focus}=useShotClock(moment,id)
  const frame=useStrikeFrame(current)
  const beat=frame.beat
  const style = strikeStyle(moment,id)
  const lob=id.endsWith(':lob')
  const [power, change] = useState(presetPower(style,id))
  const [assist,guide]=useState(false)
  const [fake,bluff]=useState(50)
  const keeper = keeperPose(moment, beat,fake)
  function shoot({ x, y }: Target, force=power) {
    submit(id + '@' + [x,y,force,beat,fake].join(',') + (awake ? '!' : ''))
  }
  const ready=duel && <><div className="my-1 text-xs font-bold text-lime-300">只锁方向，时机仍在走 · 确认时才出脚</div>
    <ChipRead m={moment} id={id} beat={beat}/><StrikeTime style={style} beat={beat}/></>
  const stamp=<FrameLabel m={moment} id={id} fake={fake} live={duel} hint={keeper.hint} beat={beat}/>
  const locked=useShotAim(moment,shoot,()=>freeze(undefined),power,{style,ready,stamp,press:frame.press})
  const quick=direct(duel,paused,locked.staged,locked.point)
  const {drag,events}=useQuickStrike({distance:distanceFor(style,id),power,change,quick,watch,focus,freeze,beat,kick:shoot,aim:locked.aim,staged:locked.staged})
  const target=drag?.point??locked.point
  function frameLock(t?:number){
    if(t==null)frame.press.onPointerCancel()
    else frame.press.onPointerDown()
  }
  function aimAt(p:Target){freeze(beat);locked.aim(p)}
  const hint=aimLabel(locked.staged)
  return <section aria-label="射门对决" className="my-2 quick-shot">
    <Watch keeper={keeper} id={id} beat={beat} style={style} live={isLive(moment,reduce,paused,assist)}/>
    <div className="relative"><svg viewBox="0 0 500 280" className="w-full touch-none rounded-xl" aria-label={hint}
      {...events}>
      <Goal />
      <FlightZones style={style}/>
      <Keeper m={moment} beat={beat} fake={fake} lob={lob} chip={chipShot(id)}/>
      <Sweep m={moment} id={id} beat={beat}/>
      {target && <path d={'M250 236L' + xPos(target.x) + ' ' + yPos(target.y)} stroke="#ecff59" strokeDasharray="9 5" strokeWidth="4"/>}
      <ShotDial m={moment} id={id} beat={beat} fake={fake} x={selectedX(target)}/>
      <Crosshair enabled={quick} drag={drag}/>
      <Ball x={250} y={236} r={1}/>
    </svg>
    <ShotTrigger point={duel?locked.point:undefined} focus={focus} shoot={shoot}/></div>
    {quick && <InstantHint frame={frame}/>}
    {lob && <LobDepth advance={keeper.advance}/>}
    <FeintShot moment={moment} id={id} choice={fake} set={bluff}/>
    {watch && <span className="text-xs">恢复后再选角，确认时才出脚</span>}
    <ShotTiming duel={duel} style={style} beat={beat} selected={!!locked.point}/>
    <Charge style={style} power={power} change={change}/>
    {locked.controls ?? <>{controls(locked.staged,frame.direct)}
    {!watch && <><Help moment={moment} paused={paused} reduce={reduce} assist={assist} guide={guide}/>
    <FinishButtons id={id} style={style} beat={beat} {...strikeButtons(quick && frame.direct,{press:frameLock,shoot},{press:freeze,shoot:aimAt})}/></>}</>}
  </section>
}

function ShotTiming({style,duel,beat,selected}:{style:ReturnType<typeof strikeStyle>;duel:boolean;beat:number;selected:boolean}){
  if(!style || (duel && selected))return null
  const bar=<StrikeTime style={style} beat={beat}/>
  return duel?<LiveInterval tip={techniqueCue(style,beat,'')}>{bar}</LiveInterval>:bar
}

function Help({moment,paused,reduce,assist,guide}:{
  moment:KeyMoment;paused:boolean;reduce?:boolean;assist:boolean;guide:(value:boolean)=>void
}) {
  if(!moment.id.includes(':wing:') || !(paused||reduce)) return null
  return <button aria-pressed={assist} className="btn-ghost min-h-11 text-xs"
    onClick={()=>guide(!assist)}>{assist?'关闭提示':'辅助提示'}</button>
}

function isLive(m:KeyMoment,reduce:boolean|undefined,paused:boolean,assist:boolean) {
  if(m.id.includes(':wing:'))return !assist || (!reduce&&!paused)
  return !reduce && !paused && m.id.includes(':rushline:')
}

type ShotInfo={id:string;style:ReturnType<typeof strikeStyle>;beat:number}
function posture(id:string,hint:string) {
  if(id.endsWith(':panenka'))return hint
  return hint.replace('扑向','微倾向')
}

function Watch({keeper,id,style,beat,live}:ShotInfo & {keeper:ReturnType<typeof keeperPose>;live:boolean}) {
  const lob=id.endsWith(':lob')
  const chip=id.endsWith(':panenka')
  return (
    <div className="mb-2 flex items-center justify-between gap-1 text-sm font-bold">
      <span>{lob?'门将出击':'门将重心 · '+posture(id,keeper.hint)}</span><span className="text-accent">{live || lob?'看站位出脚':techniqueCue(style,beat,shotCue(keeper, chip))}</span>
    </div>
  )
}

function FinishButtons({id,style,beat,freeze,shoot}:ShotInfo & {freeze:(t?:number)=>void;shoot:(a:Target)=>void}) {
  const chip=id.endsWith(':panenka')
  const lob=id.endsWith(':lob')
  return <>
    <div className="strike-angles grid grid-cols-3 gap-1">{[39,50,61].map((x,i) =>
      <button key={x} type="button" className="btn-secondary min-h-12 px-1 text-sm" onPointerDown={()=>freeze(beat)} onPointerLeave={()=>freeze(undefined)} onPointerCancel={()=>freeze(undefined)} onClick={() => shoot({x,y:style?.y ?? (lob?12:16)})}>
        {zoneName(style,i,chip || lob)}
      </button>)}</div>
    {!lob && !style && <p className="mt-2 text-xs leading-5">{chip ? '轻挑中路，别发大力。' : '等重心偏移，打另一侧。'}</p>}
  </>
}
