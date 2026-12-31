import {keeperPose,type KeyMoment} from '../../../domain'

type Point={x:number;y:number}
type Props={chip?:boolean;m:KeyMoment;beat:number;lob?:boolean;fake?:number;catchAt?:Point;time?:number}
const edge='#091935'

function KeeperHead({look}:{look:number}) {
  return <g aria-label="门将视线" transform={'translate(0 -34) rotate('+look*9+')'} stroke={edge} strokeWidth="1.6" strokeLinejoin="round">
    <path d="M-6 3V13L0 17L7 13L6 2Z" fill="#ae5e43"/>
    <path d="M-12 -4L-9 6L-2 11H3L10 4L12 -6L-1 -11Z" fill="#ffc391"/>
    <path d="M-12 -4L-6 4L4 10L-2 11L-9 7Z" fill="#cb7452" stroke="none"/>
    <path d="M-11 0L-16 -8L-11 -8L-15 -13L-6 -11L-5 -16L0 -13L10 -16L9 -13L15 -12L12 -5L10 1L8 -6L3 -4L4 -7L-3 -3L-3 -6L-9 -3Z" fill="#b34e26"/>
    <path d="M-9 -10L-5 -9L-5 -12L0 -10L8 -13" stroke="#ffad52" fill="none"/>
    {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
      <path d="M1 0L8 -2L7 2H3Z" fill="white" strokeWidth="1"/>
      <circle cx={4.3+side*look} cy=".5" r="1.25" fill={edge} stroke="none"/>
    </g>)}
    <path d="M-3 7L3 6M0 2L-1 4" fill="none" strokeWidth="1.2"/>
  </g>
}

function Glove({p,side}:{p:Point;side:number}) {
  return <g data-glove={side} transform={'translate('+p.x+' '+p.y+') scale('+side+' 1) rotate(24)'} stroke={edge} strokeWidth="1.8" strokeLinejoin="round">
    <path d="M-6 6L-11 -2L-10 -6L-6 -4L-6 -11L-3 -12L-1 -7L0 -14H3L4 -8L6 -12L9 -10L8 -4L11 -6L12 -3L7 6Z" fill="#fffdf4"/>
    <path d="M-6 7H7L6 11H-5Z" fill="#73eada"/>
    <path d="M-5 0L0 4L6 -3L3 5H-3Z" fill="#41688b" stroke="none"/>
  </g>
}

function Arm({p,side,stretch}:{p:Point;side:number;stretch:number}) {
  const x=side*16
  const elbow={x:(p.x+x)/2+side*(6-stretch*6),y:(p.y-18)/2+13*(1-stretch)}
  const path='M'+x+' -16L'+elbow.x+' '+elbow.y+'L'+p.x+' '+p.y
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} stroke={edge} strokeWidth="15"/>
    <path d={path} stroke="#ed5725" strokeWidth="11"/>
    <path d={'M'+x+' -18L'+elbow.x+' '+(elbow.y-3)} stroke="#ffac39" strokeWidth="3"/>
    <Glove side={side} p={p}/>
  </g>
}

function Leg({side,drive}:{side:number;drive:number}) {
  return <g transform={'scale('+side+' 1) rotate('+drive*18+' 8 12)'} stroke={edge} strokeWidth="2.3" strokeLinejoin="round">
    <path d="M1 10L15 9L26 24L31 47L21 50L15 31L4 23Z" fill="#232c48"/>
    <path d="M18 35L28 32L32 47L21 49Z" fill="#ff7227"/>
    <path d="M22 46L30 44L42 50V54H20Z" fill="#f4f7f4"/>
    <path d="M15 13L21 23M22 38L28 36" stroke="#fff"/>
  </g>
}

function reach(x:number,y:number,side:number,angle:number,at?:Point) {
  if(!at)return {x:side*48,y:-31}
  const a=-angle*Math.PI/180
  return {x:(at.x-x)*Math.cos(a)-(at.y-y)*Math.sin(a),y:(at.y-y)*Math.cos(a)+(at.x-x)*Math.sin(a)}
}

function shift(m:KeyMoment,props:Props){
  const pose=keeperPose(m,props.beat,props.fake)
  const feint=props.fake===20||props.fake===80
  const wait=m.id.includes(':cinema:') && !props.chip && !feint
  const release=wait?Math.min(1,(props.time??0)*2.2):1
  return {...pose,t:pose.t*(.19+.81*release)}
}

function motionPhase(angle:number){return Math.abs(angle)>28?'dive':'lean'}

export function Keeper(props:Props) {
  const {lob,catchAt,time=0}=props
  const pose=shift(props.m,props)
  const depth=lob?pose.advance:0
  const lean=pose.t*pose.direction
  const ready=250+lean*(lob?23:150)
  const dive=catchAt?Math.min(1,time*1.35):0
  const side=catchAt && catchAt.x<250?-1:1
  const x=ready+((catchAt?.x??250)-side*43-ready)*dive
  const y=106+depth*45-14*Math.sin(Math.PI*pose.t)+((catchAt?.y??90)-90)*dive*.68
  const angle=lean*(lob?12:67)*(1-dive)+side*dive*42
  return <>
    <ellipse cx={x} cy={157+depth*54} rx={42+pose.t*26} ry="6" fill="#052330" opacity=".56"/>
    <g aria-label="守门姿势" data-phase={motionPhase(angle)} transform={'translate('+x+' '+y+') rotate('+angle+') scale('+(1+depth*.33*(1-dive))+')'}>
      {[-1,1].map(n=><Leg key={n} side={n} drive={lean*n}/>)}
      <path d="M-9 -23L-22 -19L-16 14L-20 17L0 19L19 16L16 11L22 -18L8 -24Z" fill="#ff6a1c" stroke={edge} strokeWidth="2.5"/>
      <path d="M-16 -10L0 -2L16 -10M-16 -3L0 5L16 -3" stroke="#ffe8a4" strokeWidth="3.5" fill="none"/>
      <path d="M-14 13L11 6L2 12L15 12L17 15L-16 16Z" fill="#b92c28"/>
      {[-1,1].map(n=><Arm key={n} side={n} stretch={pose.t} p={reach(x,y,n,angle,n===side && dive>.93?catchAt:undefined)}/>)}
      <KeeperHead look={lean}/>
    </g>
  </>
}
