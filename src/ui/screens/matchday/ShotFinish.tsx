import { passReceiver, parseTouch } from '../../../domain'
import { useGameStore } from '../../../store'
import { useKit } from './ReadPlay'
import { PitchGrass } from './PitchGrass'
import { Athlete } from './PlayerFigure'

export function useReceiver(right=false) {
  return useGameStore(s=>{
    const w=s.world
    const r=w?.lastMatch
    if(!w || !r) return
    return passReceiver(r,r.homeId===w.clubId?'home':'away',w.office?.pitch?.partner,right)
  })
}

function Net({stretch}:{stretch:number}) {
  return <g fill="none" stroke="white">
    <path d="M117 117V24H383V117" strokeWidth="7"/>
    {Array.from({length:14},(_,i)=><path key={i}
      d={'M'+(128+i*19)+' 26q'+stretch+' 37 0 92'} opacity=".45" strokeWidth="1.8"/>)}
    <path d="M117 42H383M117 59H383M117 77H383M117 94H383M38 173H462" opacity=".64" strokeWidth="2"/>
  </g>
}

function receiverName(mate:ReturnType<typeof useReceiver>) {
  return mate && (mate.nameZh??mate.name)+' · '+mate.number+' 号　'
}

export function ShotFinish({id,goal,time,wing,swapped=false,scorer}:{id:string;goal:boolean;time:number;wing:boolean;swapped?:boolean;scorer?:ReturnType<typeof useReceiver>}) {
  const side=parseTouch(id)!.x<50?-1:1
  const runner=useReceiver(wing && (side>0)!==swapped)
  const mate=scorer??runner
  return <FinishFrame side={side} mate={mate} time={time} goal={goal}/>
}

function FinishFrame({side,mate,time,goal}:{side:number;mate:ReturnType<typeof useReceiver>;time:number;goal:boolean}){
  const kit=useKit()
  const shooter=250+side*117
  const t=Math.min(1,Math.max(0,(time-.12)*1.26))
  const dive=Math.min(1,t*(goal?.52:1.35))
  const end=250-side*(goal?113:80)
  const x=shooter+(end-shooter)*t
  const y=245+(goal?-187:-152)*t-Math.sin(t*Math.PI)*52
  return <figure aria-label="队友接球射门" className="my-2 overflow-hidden rounded-xl bg-slate-950">
    <svg viewBox="0 0 500 282" role="img" aria-label="接应队友与守门员" className="w-full">
      <PitchGrass/>
      <Net stretch={goal && t>.84?-side*16:0}/>
      <Athlete pose={{x:250-side*dive*58,y:129,shirt:1,angle:-side*dive*65,stride:dive,kick:0,keeper:true,rival:true,color:'#ff8021'}}/>
      <Athlete pose={{x:shooter,y:260,shirt:mate?.number??11,color:kit.color,angle:-side*13,stride:.75,
        kick:Math.sin(Math.PI*Math.min(1,time*2.5)),rival:false}}/>
      <path d={'M'+shooter+' 245Q250 103 '+x+' '+y} stroke="#e6ff67" strokeWidth="4" strokeDasharray="8 6" fill="none"/>
      <circle cx={x} cy={y} r={12-5*t} fill="white" stroke="#091729" strokeWidth="3"/>
    </svg>
    <figcaption className="text-sm text-lime-200 font-bold p-2 text-center">
      {receiverName(mate)}{goal?'队友破门 · 记助攻':'门将扑出 · 传球成功'}
    </figcaption>
  </figure>
}
