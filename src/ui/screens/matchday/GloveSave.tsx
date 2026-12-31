import {GuardAngle} from './GuardAngle'
import {KeeperDeck} from './KeeperDeck'
import {ballAt,flightKind,HeightLine,ReadHeight} from './BallHeight'
import {useState,type PointerEvent} from 'react'
import {goalPlane,parseTouch,type KeyMoment} from '../../../domain'
import {PitchGrass} from './PitchGrass'
import {Athlete} from './PlayerFigure'
import {useKit} from './ReadPlay'
import {useWindup} from './KeeperRead'
import {useFlight} from './useFlight'

type Spot={x:number;y:number}
const zones=[{x:22,y:24},{x:78,y:24},{x:22,y:76},{x:78,y:76}]
function label(p:Spot){return (p.x<50?'左':'右')+(p.y<50?'上':'下')+'角'}

function Glove({p}:{p:Spot}) {
  return <g transform={'translate('+p.x*5+' '+p.y*3+') scale('+(p.x<50?1:-1)+' 1) rotate(-16)'}
    fill="#faffec" stroke="#0b1b30" strokeWidth="3" strokeLinejoin="round">
    <path d="M-26 89L-19 23L-33 3L-31 -31Q-28 -39 -22 -30L-20 -9L-20 -42Q-16 -51 -10 -43L-8 -14L-6 -48Q-1 -56 4 -46L6 -13L9 -40Q14 -48 19 -39L18 -4L30 -18Q42 -24 41 -13L23 15L13 26L17 89Z"/>
    <path d="M-21 23L15 23L17 53L-24 50Z" fill="#f86533"/>
    <path d="M-19 32L14 35M-16 12L3 0L17 6M-27 -19H-23M-17 -27H-10M-5 -30H4M11 -24H18" fill="none"/>
  </g>
}

function Flight({m,t,hand}:{m:KeyMoment;t:number;hand?:Spot}){
  const kit=useKit()
  const end=goalPlane(m)
  const kind=flightKind(m.id)
  const {x,y}=ballAt(end,t,kind)
  const r=7+22*t*t
  return <>
    <PitchGrass near/>
    <path d="M0 294V6H500V294M5 293H495" stroke="white" strokeWidth="8" fill="none"/>
    <path d="M18 265L172 88H328L482 265M71 207H429" stroke="#fff9" strokeWidth="3" fill="none"/>
    <Athlete pose={{x:250,y:137,shirt:9,rival:true,color:kit.opponent,stride:.65,angle:(x-250)/13,kick:1-t}}/>
    <HeightLine end={end} t={t} kind={kind}/>
    <g transform={'translate('+x+' '+y+') scale('+r/20+') rotate('+t*340+')'}>
      <circle r="20" fill="white" stroke="#081728" strokeWidth="2"/>
      <path d="M-8 -4L0 -9L8 -4L5 6H-5ZM-18 6L-11 7L-9 16ZM10 14L12 5L19 1ZM-10 -16L-7 -11H5L8 -17Z" fill="#13263c"/>
    </g>
    {hand && <Glove p={hand}/>}
  </>
}

function target(e:PointerEvent<SVGSVGElement>){
  const r=e.currentTarget.getBoundingClientRect()
  const unit=(n:number)=>Math.max(0,Math.min(100,Math.round(n*100)))
  return {x:unit((e.clientX-r.left)/r.width),y:unit((20+260*(e.clientY-r.top)/r.height)/300)}
}

export function GloveSave({moment,id,submit}:{moment:KeyMoment;id:string;submit:(s:string)=>void}){
  const [fixed,pause]=useState(false)
  const [picked,pick]=useState<Spot>()
  const {phase,reduce}=useWindup(22,fixed)
  const [hand,move]=useState<Spot>()
  const beat=reduce?94:phase
  const save=(p:Spot)=>!fixed && submit(id+'@'+[p.x,p.y,65,beat,62].join(','))
  if(isPosition(moment,id))return <GuardAngle m={moment} save={save}/>
  return <section className="my-2">
    <p className="mb-2 min-h-10 text-sm font-bold">{fixed?'先选一角，恢复后看准时机，点同一位置扑救。':
      (flightKind(moment.id)??'看腰线和球影')+'。向球路滑扑，或点选四角。'}</p>
    <svg className="w-full touch-none rounded-xl" role="img" aria-label="门将第一视角" viewBox="0 20 500 260"
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);move(target(e))}}
      onPointerMove={e=>{if(e.buttons)move(target(e))}} onPointerCancel={()=>move(undefined)}
      onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))save(target(e))}}>
      <Flight m={moment} t={Math.min(1,beat/95)} hand={hand}/>
    </svg>
    <Corners fixed={fixed} picked={picked} save={save} pick={p=>{pick(p);move(p)}}/>
    {!reduce && <KeeperDeck><button className="btn-secondary min-h-11 text-xs" onClick={()=>pause(!fixed)}>
      {fixed?'恢复实时 · 看准再行动':'定格读球'}
    </button></KeeperDeck>}
  </section>
}

function Corners({fixed,picked,save,pick}:{fixed:boolean;picked?:Spot;save:(p:Spot)=>void;pick:(p:Spot)=>void}){
  return <div className="grid grid-cols-2 gap-2 mt-2" aria-label="固定出手区">
    {zones.map((p,i)=><div key={label(p)} className="lane-key" data-reading={fixed||undefined}>
      <button disabled={fixed} aria-pressed={picked===p}
        className={(picked===p?'btn-primary':'btn-secondary')+' min-h-12 w-full'}
        onClick={()=>save(p)}>{!fixed && picked===p?'现在扑'+label(p):label(p)}</button>
      {fixed && <button className="lane-pick" aria-label={'预选'+label(p)} aria-pressed={picked===p} onClick={()=>pick(p)}>
        {['↖','↗','↙','↘'][i]} {picked===p?'已选':'预选'}
      </button>}
    </div>)}
  </div>
}

export function GloveReplay({moment,id}:{moment:KeyMoment;id:string}) {
  const t=useFlight()
  const p=parseTouch(id)!
  const d=Math.min(1,t*1.22)
  return <figure aria-label="手套与射门落点">
    <svg viewBox="0 0 500 300" className="w-full rounded-xl">
      <Flight m={moment} t={d} hand={{x:50+(p.x-50)*d,y:100+(p.y-100)*d}}/>
    </svg>
    <figcaption className="text-center text-sm font-bold">{isPosition(moment,id) && (p.x<50?'封左柱 · ':'封右柱 · ')}射向{label(goalPlane(moment))}　·　手套扑向{label(p)}</figcaption>
    <ReadHeight end={goalPlane(moment)} hand={p}/>
  </figure>
}


function isPosition(m:KeyMoment,id:string){
  return m.id.includes(':angle:') && id.split('@')[0]==='position'
}
