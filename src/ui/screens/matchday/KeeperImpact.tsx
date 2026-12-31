import { useKit } from './ReadPlay'
import { Athlete } from './PlayerFigure'
import { useFlight } from './useFlight'
import { PitchGrass } from './PitchGrass'

type Props={loose?:boolean;left:boolean;diveLeft:boolean;success:boolean;pair:boolean;error:number}

function Gloves({stretch}:{stretch:number}) {
  return <g stroke="#091931" strokeWidth="3" strokeLinejoin="round">
    {[-1,1].map(side=><g key={side} transform={'translate('+(side*20)+' -29) rotate('+side*(104+stretch*52)+')'}>
      <path d="M-7 1L-6 29L-11 51L1 54L6 31L7 1Z" fill="#eb9958"/>
      <path d="M-8 42L4 43L8 62L4 70L-6 71L-12 62L-14 54L-10 51Z" fill="#fff"/>
      <path d="M-10 51H5M-6 69V60M0 68V61" stroke="#ef592c"/>
    </g>)}
  </g>
}

function Keeper({x,y,angle,stretch}:{x:number;y:number;angle:number;stretch:number}) {
  const kit=useKit()
  return <g transform={'translate('+x+' '+y+') rotate('+angle+')'} stroke="#051e35" strokeWidth="3" strokeLinejoin="round">
    <path d="M-12 11L-17 45L-30 72L-19 78L0 48L5 20L18 43L23 68L34 65L31 38L13 8Z" fill="#ffc081"/>
    <path d="M-18 48L-2 52L-18 80L-39 78L-35 71L-28 69ZM19 47L32 42L35 63L47 69L42 75L23 73Z" fill="#f5fcff"/>
    <path d="M-15 1H15L22 28L5 32L0 21L-6 31L-22 26Z" fill="#173255"/>
    <Gloves stretch={stretch}/>
    <path d="M-9 -41L-27 -34L-30 -17L-18 -14L-17 9L16 9L18 -14L30 -17L27 -34L10 -41Z" fill={kit.color}/>
    <path d="M-10 -36L-15 -52L-12 -64L-7 -62L-3 -69L2 -65L11 -66L10 -61L16 -59L10 -36Z" fill="#13213c"/>
    <text y="0" textAnchor="middle" fontWeight="950" fontSize="23" fill="white" paintOrder="stroke">{kit.number}</text>
  </g>
}

function ImpactBall({x,y,hit}:{x:number;y:number;hit:boolean}) {
  return <g transform={'translate('+x+' '+y+')'}>
    {hit && <g aria-label="手套触球" stroke="#e8ff69" strokeWidth="4">
      <path d="M-47 -28L-19 -10M-42 22L-17 10M15 -15L40 -37M18 9L55 20"/>
      <circle r="21" fill="none" strokeWidth="2" />
    </g>}
    <circle r="12" fill="white" stroke="#031931" strokeWidth="3"/>
    <path d="M-5 -2L0 -6L5 -2L3 4H-3ZM-9 6L-3 8L-5 11L-10 8ZM7 -9L11 -3L7 -3Z" fill="#132445"/>
  </g>
}

export function KeeperImpact({loose,left,diveLeft,success,pair,error}:Props) {
  const kit=useKit()
  const clock=useFlight()
  const t=Math.min(1,clock*1.42)
  const side=left?-1:1
  const dive=diveLeft?-1:1
  const late=success?0:Math.min(.38,Math.abs(error)/80)
  const stretch=Math.min(1,Math.max(0,(t-.14-late)/.86))
  const ballX=250+side*151*t
  const end=loose?86:442
  const ballY=95+t*72-45*Math.sin(Math.PI*t)+(!success?Math.max(0,clock-.71)*end:0)
  return <svg role="img" aria-label="来球轨迹与我的移动路线" viewBox="0 0 500 300" className="w-full">
    <PitchGrass near/>
    <path d="M0 121H500M0 249H500M13 292V12H487V292" stroke="#fff" strokeWidth="6" fill="none"/>
    <Athlete pose={{x:250,y:95,angle:side*14,kick:1-t,stride:t,shirt:9,rival:true,color:kit.opponent}}/>
    {pair && <g aria-label="搭档封近角">
      <Athlete pose={{x:250-side*(74+t*31),y:155,angle:-side*18,kick:t,stride:.8,shirt:kit.mate??6,color:kit.color,rival:false}}/>
    </g>}
    <ellipse cx={250+dive*90*stretch} cy="278" rx={40+52*stretch} ry="8" opacity=".3"/>
    <path d={'M250 95Q'+(250+side*94)+' 39 '+ballX+' '+ballY} stroke="#fff8" strokeWidth="4" fill="none"/>
    <Keeper x={250+71*dive*stretch} y={217-18*stretch} angle={dive*73*stretch} stretch={stretch}/>
    <g aria-label={loose?'门前活球':undefined}><ImpactBall x={ballX} y={ballY} hit={success && t>.91}/></g>
  </svg>
}
