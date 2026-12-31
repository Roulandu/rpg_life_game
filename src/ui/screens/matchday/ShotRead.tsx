import {presetPower,useShotAim} from './ShootConfirm'
import {FeintShot} from './FeintShot'
import { useState, type PointerEvent } from 'react'
import { Charge, FlightZones, techniqueCue, zoneName, shotMotion } from './PowerShot'
import { overBar, strikeStyle, keeperPose, parseTouch, type KeyMoment } from '../../../domain'
import { useWindup } from './KeeperRead'
import { useFlight } from './useFlight'
import stands from './grandstand.webp'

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

function Keeper({ m, beat, lob,fake }: { m: KeyMoment; beat: number; lob?:boolean;fake?:number }) {
  const { t, direction,advance } = keeperPose(m, beat,fake)
  const dx = direction * (lob?23:150) * t
  const depth=lob ? advance : 0
  return <g transform={'translate(' + (250 + dx) + ' ' + (107 + depth * 48 - 14 * Math.sin(Math.PI * t)) + ') scale('+(1+depth*.39)+')'}>
    <ellipse rx="45" ry="6" cy="53" fill="#01232b" opacity=".45"/>
    <g transform={'rotate(' + direction * t * (lob?12:72) + ')'} stroke="#0a1d38" strokeWidth="3" strokeLinejoin="round">
      {[-1,1].map(side => <g key={side} transform={'scale(' + side + ' 1)'}>
        <path d="M2 9L19 29L26 50L37 48L27 22L14 8Z" fill="#253145"/>
        <path d="M24 47L33 45L44 51L23 53Z" fill="#fff"/>
        <path d="M13 -18L31 -4L55 -26" strokeWidth="12" fill="none" stroke="#fb5c22"/>
        <path d="M47 -25L51 -36L55 -35L61 -42L68 -36L63 -26L54 -20Z" fill="#fff"/>
      </g>)}
      <path d="M-16 16L-23 -19L-8 -28H8L23 -19L16 16Z" fill="#ff7127"/>
      <path d="M-18 -12L0 0L18 -12" stroke="white" strokeWidth="6" fill="none"/>
      <circle cy="-34" r="12" fill="#f8bd8f"/>
      <path d="M-12 -30L-16 -46L-2 -48L11 -46L14 -37L3 -39L-6 -36Z" fill="#081a30"/>
    </g>
  </g>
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

export function StrikeReplay({ moment, id, success }: {moment: KeyMoment; id: string; success: boolean}) {
  const t = useFlight()
  const aim = parseTouch(id)!
  const chip = /(^|:)(panenka|lob)@/.test(id)
  const {lift,bend}=shotMotion(moment,id,t)
  const x = 250 + (xPos(aim.x) - 250) * t + (aim.x<50?bend:-bend)
  const target = overBar(moment,id,aim) ? -20 : yPos(aim.y)
  const y = 236 + (target - 236) * t - lift
  const side = aim.x < 46 ? '左角' : aim.x > 54 ? '右角' : '中路'
  return <figure className="overflow-hidden rounded-xl bg-slate-950">
    <figcaption className="px-2 py-2 text-xs font-bold text-lime-200">出脚瞬间 · 门将{keeperPose(moment,aim.timing,aim.curve).hint} · {side} · 力度 {aim.power}</figcaption>
    <svg viewBox="0 0 500 280" role="img" aria-label="触球回放 · 门将移动和射门落点" className="w-full rounded-xl">
    <Goal />
    <Keeper m={moment} beat={aim.timing} fake={aim.curve} lob={id.includes(":lob@")} />
    <path d={'M250 236Q' + (250+x)/2 + ' ' + ((236+y)/2 - (chip ? 134 : 33) * t) + ' ' + x + ' ' + y}
      stroke={success ? '#edff58' : '#ffae67'} strokeWidth="4" strokeDasharray="8 7" fill="none"/>
    <Ball x={x} y={y} r={1 - t * .52} />
  </svg></figure>
}

function locate(e: PointerEvent<SVGSVGElement>) {
  const box = e.currentTarget.getBoundingClientRect()
  const x = 36 + ((e.clientX - box.left) / box.width * 500 - 40) / 15
  const y = 8 + ((e.clientY - box.top) / box.height * 280 - 38) / 7
  return { x: Math.round(x), y: Math.round(y) }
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

function aimLabel(staged:boolean){return staged?'拖动瞄准，松手调整力度':'拖动射门，松手出脚'}

type Props = { moment: KeyMoment; id: string; awake: boolean; submit: (id: string) => void }

export function ShotRead({ moment, id, awake, submit }: Props) {
  const { phase, reduce } = useWindup(32)
  const [manual, adjust] = useState(50)
  const [drag, move] = useState<Target>()
  const style = strikeStyle(moment,id)
  const lob=id.endsWith(':lob')
  const [power, change] = useState(presetPower(style,id))
  const [released, freeze] = useState<number>()
  const [paused,pause] = useState(false)
  const [assist,guide]=useState(false)
  const beat = released ?? (reduce || paused ? manual : phase)
  const [fake,bluff]=useState(50)
  const keeper = keeperPose(moment, beat,fake)
  function shoot({ x, y }: Target) {
    submit(id + '@' + [x,y,power,beat,fake].join(',') + (awake ? '!' : ''))
  }
  const locked=useShotAim(moment,shoot,()=>freeze(undefined),power,style)
  const target=drag??locked.point
  const hint=aimLabel(locked.staged)
  return <section aria-label="射门对决" className="my-2">
    <Watch keeper={keeper} id={id} beat={beat} style={style} live={isLive(moment,reduce,paused,assist)}/>
    <svg viewBox="0 0 500 280" className="w-full touch-none rounded-xl" aria-label={hint}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); freeze(beat); move(locate(e)) }}
      onPointerMove={e => { if (e.buttons) move(locate(e)) }} onPointerCancel={() => {freeze(undefined);move(undefined)}}
      onPointerUp={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) locked.aim(locate(e)); move(undefined) }}>
      <Goal />
      <FlightZones style={style}/>
      <Keeper m={moment} beat={beat} fake={fake} lob={lob}/>
      {target && <path d={'M250 236L' + xPos(target.x) + ' ' + yPos(target.y)} stroke="#ecff59" strokeDasharray="9 5" strokeWidth="4"/>}
      <Ball x={250} y={236} r={1}/>
    </svg>
    {lob && <LobDepth advance={keeper.advance}/>}
    <FeintShot moment={moment} id={id} choice={fake} set={bluff}/>
    <Charge style={style} power={power} change={change}/>
    {locked.controls ?? <><div className="mb-1 flex items-center gap-2">
      {!reduce && <button className="btn-ghost min-h-11 shrink-0 text-xs" onClick={()=>{adjust(beat);pause(!paused)}}>
        {paused?'恢复实时':'定格瞄准'}</button>}
      {reduce || paused ? <input type="range" aria-label="出脚时机" value={manual} className="min-w-0 flex-1" onChange={e=>adjust(+e.target.value)}/>
        : <span className="text-xs">按住球，拖向球门后松手。也能直接选方向。</span>}
    </div>
    <Help moment={moment} paused={paused} reduce={reduce} assist={assist} guide={guide}/>
    <FinishButtons id={id} style={style} beat={beat} freeze={freeze} shoot={p=>{freeze(beat);locked.aim(p)}}/></>}
  </section>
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
function Watch({keeper,id,style,beat,live}:ShotInfo & {keeper:ReturnType<typeof keeperPose>;live:boolean}) {
  const lob=id.endsWith(':lob')
  const chip=id.endsWith(':panenka')
  return (
    <div className="mb-2 flex items-center justify-between gap-1 text-sm font-bold">
      <span>{lob?'门将出击':'门将重心 · '+keeper.hint}</span><span className="text-accent">{live || lob?'看站位出脚':techniqueCue(style,beat,shotCue(keeper, chip))}</span>
    </div>
  )
}

function FinishButtons({id,style,beat,freeze,shoot}:ShotInfo & {freeze:(t?:number)=>void;shoot:(a:Target)=>void}) {
  const chip=id.endsWith(':panenka')
  const lob=id.endsWith(':lob')
  return <>
    <div className="grid grid-cols-3 gap-1">{[39,50,61].map((x,i) =>
      <button key={x} type="button" className="btn-secondary min-h-12 px-1 text-sm" onPointerDown={()=>freeze(beat)} onPointerLeave={()=>freeze(undefined)} onPointerCancel={()=>freeze(undefined)} onClick={() => shoot({x,y:style?.y ?? (lob?12:16)})}>
        {zoneName(style,i,chip || lob)}
      </button>)}</div>
    {!lob && !style && <p className="mt-2 text-xs leading-5">{chip ? '轻挑中路，别发大力。' : '等重心偏移，打另一侧。'}</p>}
  </>
}
