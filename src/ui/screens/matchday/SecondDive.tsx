import {controlWindow,type KeyMoment} from '../../../domain'
import {ContactRing} from './ContactRing'
import {FieldBall} from './FieldBall'
import {PitchGrass} from './PitchGrass'
import {useKit} from './ReadPlay'
import {useFlight} from './useFlight'

export function rebound(m:KeyMoment,id:string) {
  return m.id.includes(':onframe:') && /^seq:2:(press|recover)(@|$)/.test(id)
}

function LowCamera(){
  return <>
    <PitchGrass horizon={91}/>
    <path d="M0 124L500 114M0 214L500 214" stroke="#fff" strokeWidth="9" opacity=".85"/>
    <path d="M0 0H43L34 214H4ZM500 0H457L466 214H496Z" fill="#d4f9ff" stroke="#092536" strokeWidth="5"/>
    <path d="M34 215L0 245M465 215L500 245" stroke="white" strokeWidth="13"/>
    <path d="M0 194L161 175L0 200M500 127L362 147L500 133M0 91L147 116L0 97M500 225L329 194L500 234" fill="white" opacity=".8"/>
  </>
}

function looseBall(m:KeyMoment,side:number,t:number){
  const first=m.sequence?.[0]?.split('@')[0]??'seq:1:block'
  const start=controlWindow(m,first).run==='左'?-1:1
  const x=250+start*94*(1-t)+side*135*t
  const y=126+55*t-Math.sin(t*Math.PI)*71
  return {x,y,r:13+12*t}
}

type Read={m:KeyMoment;turn:number;direction:number;delta:number;margin:number}
export function ReboundRead({m,turn,direction,delta,margin}:Read){
  const t=turn*turn
  const p=looseBall(m,direction,t)
  return <svg role="img" aria-label="门线前的第二落点" viewBox="0 0 500 260" className="w-full rounded-xl">
    <LowCamera/>
    <ellipse cx={p.x} cy={130+58*t} rx={18+7*t} ry="6" opacity=".4"/>
    <path d={'M'+(p.x-direction*54)+' '+(p.y-28)+'l'+direction*54+' 28'} stroke="#fff9" strokeWidth="7"/>
    <g transform={'translate('+p.x+' '+p.y+')'}><ContactRing delta={delta} margin={margin}/></g>
    <FieldBall {...p} spin={direction*turn*506}/>
  </svg>
}

function Palm({x,y,side}:{x:number;y:number;side:number}){
  const kit=useKit()
  return <g transform={'translate('+x+' '+y+') scale('+side+' 1) rotate(43)'} stroke="#05182c" strokeWidth="4" strokeLinejoin="round">
    <path d="M-21 14L-42 169H33L22 14Z" fill={kit.color}/>
    <path d="M-26 43L20 32L19 49L-29 67Z" fill="#f2fff7"/>
    <path d="M-19 33L-38 5L-40 -6Q-38 -14 -30 -9L-20 1L-23 -26Q-19 -38 -11 -30L-9 -8L-8 -39Q-4 -49 3 -40L5 -10L8 -38Q14 -44 19 -34L17 -6L22 -25Q31 -30 32 -19L29 11L20 31Z" fill="#faffed"/>
    <path d="M-20 23L22 21L22 39L-23 42ZM-13 0L6 14L23 -4L12 18L-8 19Z" fill="#ff692e"/>
    <text transform={'scale('+side+' 1)'} y="76" textAnchor="middle" strokeWidth="3" fill="white" paintOrder="stroke" fontSize="21" fontWeight="900">{kit.number}</text>
  </g>
}

type Shot={m:KeyMoment;left:boolean;diveLeft:boolean;success:boolean;error:number}
export function SecondDive({m,left,diveLeft,success,error}:Shot){
  const clock=useFlight()
  const t=Math.min(1,clock*1.45)
  const after=Math.max(0,clock*1.45-1)/.45
  const side=left?-1:1
  const dive=diveLeft?-1:1
  const p=looseBall(m,side,t)
  const miss=success?0:Math.min(68,Math.abs(error)*3)
  const x=p.x+side*after*(success?44:15)
  const y=p.y+after*(success?-114:69)
  return <svg role="img" aria-label="门线续扑" data-side={left?'左':'右'} viewBox="0 0 500 280" className="w-full">
    <LowCamera/>
    <path d={'M'+p.x+' '+p.y+'L'+x+' '+y} stroke={success?'#edff52':'#ff995f'} strokeWidth="9"/>
    <Palm x={250+dive*(123-miss)*t} y={316-124*t-28*after} side={dive}/>
    {success && t>.94 && <path d={'M'+p.x+' 181l-39 -33 16 39 -48 6 58 5 9 30 8 -33 50 -19 -48 3 9 -40Z'} fill="#ebff5e"/>}
    <FieldBall x={x} y={y} r={p.r+after*(success?-12:5)} spin={side*clock*630} label={success?'手套触球':'越过门线'}/>
  </svg>
}
