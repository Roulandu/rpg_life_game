import {useRef,useState} from 'react'
import {goalPlane,type KeyMoment} from '../../../domain'
import {Athlete} from './PlayerFigure'
import {useKit} from './ReadPlay'
import {ballAt,flightKind} from './BallHeight'
import {FieldBall} from './FieldBall'
import {PitchGrass} from './PitchGrass'
import {useFlight} from './useFlight'

type Spot={x:number;y:number}

function Behind({m,side}:{m:KeyMoment;side:number}){
  const kit=useKit()
  const t=useFlight(true)
  const target=goalPlane(m)
  const sample=(s:number)=>{
    const p=ballAt(target,s,flightKind(m.id))
    return {x:p.x,y:67+135*s+(p.y-148)*.64}
  }
  const ball=sample(t)
  const launch=135*t+77
  return <svg viewBox="0 0 500 300" role="img" aria-label="门后选位" className="w-full rounded-xl">
    <PitchGrass near/>
    <path d="M33 290L145 69H355L467 290M82 197H418" stroke="#fff9" strokeWidth="3" fill="none"/>
    <Athlete pose={{x:250,y:72,shirt:9,color:kit.opponent,rival:true,angle:14,stride:.5,kick:1-t}}/>
    <path d="M28 286V122H472V286" stroke="white" strokeWidth="7" fill="none"/>
    <path d="M29 204H471" stroke="#faffef" strokeDasharray="9 8" strokeWidth="2"/>
    <g>
      <ellipse cx={250+side*84} cy="278" rx="52" ry="10" fill="#061626" opacity=".45"/>
      <Athlete pose={{x:250+side*84,y:278,shirt:kit.number,color:kit.color,keeper:true,rival:false,angle:side*12,stride:.64,kick:0}}/>
    </g>
    <path d={'M'+ball.x+' '+launch+'V'+ball.y} stroke="#fff9" strokeWidth="3" strokeDasharray="4 4"/>
    <polyline points={Array.from({length:14},(_,i)=>sample(t*i/13)).map(p=>p.x+','+p.y).join(' ')}
      stroke="#efff75" fill="none" strokeWidth="5"/>
    <FieldBall x={ball.x} y={ball.y} spin={440*t} r={9+13*t}/>
  </svg>
}

export function GuardAngle({m,save}:{m:KeyMoment;save:(p:Spot)=>void}){
  const [side,step]=useState(0)
  const [play,repeat]=useState(0)
  const sent=useRef(false)
  function block(y:number){
    if(!side || sent.current)return
    sent.current=true
    save({x:side<0?22:78,y})
  }
  return <section className="my-2">
    <p className="mb-2 text-sm font-bold">{flightKind(m.id)??'门线选位'} · {side?'看球在虚线上方还是下方':'先移向一侧门柱，再判断高低'}</p>
    <Behind m={m} side={side} key={play}/>
    <div className="my-2 grid grid-cols-2 gap-2">
      {[-1,1].map(s=><button className={side===s?'btn-primary min-h-12':'btn-secondary min-h-12'}
        key={s} aria-pressed={side===s} onClick={()=>step(s)}>封{s<0?'左':'右'}柱</button>)}
      <button disabled={!side} className="btn-secondary min-h-12" onClick={()=>block(24)}>举手托高</button>
      <button disabled={!side} className="btn-secondary min-h-12" onClick={()=>block(76)}>压低重心</button>
    </div>
    <button className="btn-ghost min-h-11 w-full" onClick={()=>repeat(play+1)}>重看来球</button>
  </section>
}
