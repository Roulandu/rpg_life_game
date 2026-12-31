import { useState } from 'react'
import { parseTouch } from '../../../domain'
import { Athlete } from './PlayerFigure'
import { PitchGrass } from './PitchGrass'
import { useKit } from './ReadPlay'
import { useFlight } from './useFlight'

function Field({ x, t, power }: {x:number; t:number; power:number}) {
  const kit = useKit()
  const end = power > 94 ? x < 250 ? -12 : 512 : x
  const far = power >= 70
  const depth = far ? 91 : 168
  const kick = Math.sin(Math.PI*t)
  return <svg viewBox="0 0 500 310" className="w-full rounded-xl" role="img" aria-label="越过第一道逼抢的长传">
    <PitchGrass near/>
    <path d="M24 310L129 150H371L476 310M0 76H500M230 76A34 14 0 0 0 298 76"
      fill="none" stroke="white" strokeWidth="3"/>
    {[120,380].map((a,i)=><Athlete key={a} pose={{x:a,y:91,shirt:i ? 7 : kit.mate ?? 11,
      color:kit.color,rival:false,angle:i ? -7 : 7,stride:Math.sin(16*t),kick:0}}/>)}
    <Athlete pose={{x:240+(x-240)*t*.65,y:173,shirt:9,color:kit.opponent,rival:true,angle:12,stride:.75,kick:0}}/>
    <Athlete pose={{x:250,y:279,shirt:kit.number,color:kit.color,rival:false,angle:-7,stride:.6,kick}}/>
    <path d={'M268 268Q'+x+' '+(far ? -62 : 120)+' '+end+' '+depth}
      stroke="#eeff67" strokeDasharray="8 5" strokeWidth="4" fill="none"/>
    <circle cx={268*(1-t)**2+2*t*(1-t)*x+end*t*t}
      cy={268*(1-t)**2+2*t*(1-t)*(far ? -62 : 120)+depth*t*t} r={10-4*t} fill="white" stroke="#0a1935" strokeWidth="3"/>
  </svg>
}

export function EscapeRead({id,awake,submit}:{id:string;awake:boolean;submit:(id:string)=>void}) {
  const [power,set] = useState(65)
  const [target,aim] = useState(24)
  function send(side:number) {submit(id+'@'+[side,20,power,50,50].join(',')+(awake?'!':''))}
  return <section aria-label="越线长传">
    <p className="mb-1 text-sm font-bold">把球送过前锋头顶。力度 70–94，太重会出界。</p>
    <Field x={target*5} power={power} t={0}/>
    <label className="flex min-h-12 items-center gap-2 text-sm font-bold">力度 {power}
      <input type="range" className="min-w-0 flex-1 accent-teal" aria-label="解围力度" value={power}
        onChange={e=>set(+e.target.value)}/></label>
    <div className="grid grid-cols-2 gap-2">{[24,76].map(side =>
      <button key={side} className="btn-secondary min-h-12" onFocus={()=>aim(side)} onPointerEnter={()=>aim(side)}
        onClick={()=>send(side)}>长传{side===24?'左':'右'}路</button>)}</div>
  </section>
}

export function EscapeReplay({id}:{id:string}) {
  const t = useFlight()
  const a = parseTouch(id)!
  return <><Field x={a.x*5} t={t} power={a.power}/>
    <p className="py-1 text-sm font-bold">力度 {a.power} · {a.power < 70 ? '被前锋挡下' : a.power > 94 ? '飞出边线' : '越过逼抢'}</p></>
}
