import { useId } from 'react'
import { Athlete } from './PlayerFigure'
import { PitchGrass } from './PitchGrass'
import { useKit } from './ReadPlay'

export type Cross = {
  delta?:number; margin?:number; end?: 'attack' | 'defend'
  stage: number; side: number; mark?:number; open?:number; relay?:boolean; shot?:boolean
  result?: { x: number; y: number; success: boolean }
}

function netImpact(c:Cross) {
  if (!c.result?.success || c.end!=='attack' || c.shot===false) return 0
  return Math.max(0,c.stage-1.77)*60
}

function Net({impact}:{impact:number}) {
  const id=useId()
  return <g>
    <defs>
      <pattern id={id} width="13" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 6L6.5 0L13 6L6.5 12Z" fill="none" stroke="#fff" strokeWidth="1.3" opacity=".74"/>
      </pattern>
    </defs>
    <rect x="128" y="49" width="244" height="81" fill="#081b31" opacity=".58"/>
    <path d={'M128 49Q250 '+(36-impact*2)+' 372 49V130H128Z'} fill={'url(#'+id+')'}/>
    <path d="M128 130V49H372V130" fill="none" stroke="#051935" strokeWidth="10"/>
    <path d="M128 130V49H372V130" fill="none" stroke="white" strokeWidth="6"/>
    {impact>0 && <g aria-label="球网震动" transform={'translate(250 87) scale('+(1+impact/46)+')'}>
      <path d="M-80 -30L-125 -51M-50 -33L-68 -65M81 -22L127 -47M28 -36L48 -63" stroke="#efff6a" strokeWidth="6"/>
    </g>}
  </g>
}

function LastMan({cross:c}:{cross:Cross}) {
  const kit=useKit()
  const open=c.open??0
  const t=Math.min(1,Math.max(0,c.stage*1.6))
  const leap=Math.max(0,c.stage-1)
  const guard=-open*t
  return <>
    <Net impact={netImpact(c)}/>
    <g aria-label="门将封近角" data-open={open<0?'左':'右'}>
      <Athlete pose={{x:250+guard*(58+22*leap),y:138-17*leap,shirt:1,angle:guard*(16+47*leap),
        stride:Math.sin(t*7),kick:leap*.4,keeper:true,rival:true,color:'#ffae15'}}/>
    </g>
    {c.relay && <g aria-label="后点接应">
      <Athlete pose={{x:250+open*(164-42*t),y:181,angle:-open*11,stride:Math.cos(t*6),
        kick:Math.max(0,1-Math.abs(leap-.5)*5),shirt:kit.mate??8,color:kit.color,rival:false}}/>
    </g>}
  </>
}

export function BoxChallenge({cross:c}:{cross:Cross}) {
  const kit=useKit()
  const t=Math.min(1,c.stage)
  const guard=-(c.open??0)
  const pressure=c.mark===91 ? c.side : -c.side
  const switchRun=c.mark ? pressure*56*Math.sin(Math.PI*t):0
  return <>
    <PitchGrass horizon={128}/>
    <path d="M0 130H500M0 275H500M102 130L42 275M398 130L458 275" fill="none" stroke="#e8fff5" strokeWidth="4"/>
    {c.end==='attack' && <LastMan cross={c}/>}
    {c.end==='defend' && <g aria-label="本方门线">
      <path d="M70 310V275H430V310" fill="none" stroke="#fff" strokeWidth="7"/>
      <g aria-label="禁区抢点">
        <Athlete pose={{x:250+guard*(187-83*t)-switchRun,y:166+37*t,shirt:9,angle:-guard*14,stride:Math.cos(t*12),kick:0,color:kit.opponent,rival:true}}/>
      </g>
    </g>}
  </>
}

function arc([x,y]:number[],tx:number,ty:number,t:number,h:number) {
  return {x:x+(tx-x)*t,y:y+(ty-y)*t-4*t*(1-t)*h}
}

export function flight(c:Cross,miss:number) {
  if (c.stage<=1 || !c.result) {
    const t=Math.min(1,c.stage)
    return {x:246-c.side*miss*116+c.side*229*(1-t),y:90+miss*112-Math.sin(Math.PI*t)*74}
  }
  const {x,y,success}=c.result
  const t=c.stage-1
  if (c.relay && success) {
    const receiver=250+(c.open??1)*122
    return t<.5 ? arc([246,90],receiver,173,t*2,26) : arc([receiver,173],x,y,t*2-1,21)
  }
  return arc([246,90],x,y,t,24)
}
