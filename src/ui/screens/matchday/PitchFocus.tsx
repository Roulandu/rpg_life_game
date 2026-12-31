export type FocusClock={
  late?:boolean
  focus:(slow:boolean)=>void
  delta:number
  margin:number
  verb:string
}

function releaseHint(clock:FocusClock,side:number){
  if(clock.late)return '看最后一步'
  if(!side)return '横划选边'
  if(clock.delta < -clock.margin)return '等一等'
  if(clock.delta > clock.margin)return '晚了 · 收回重来'
  return '松手'+clock.verb
}

function bearing(side:number){
  if(side===0)return '收回取消'
  return side<0?'← 左侧':'右侧 →'
}

export function PitchFocus({clock,side}:{clock:FocusClock;side:number}){
  const ready=!clock.late && Math.abs(clock.delta)<=clock.margin
  const color=ready?'#dfff49':'white'
  return <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
    <svg viewBox="0 0 500 280" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden>
      <path d="M0 0H500V280H0Z" stroke={color} strokeWidth={ready?12:5} fill="none"/>
      {side!==0 && <g transform={side<0?'translate(500 0) scale(-1 1)':''}>
        <path d="M500 8L398 132L500 272Z" fill={color} opacity=".15"/>
        <path d="M418 102L457 139L418 176 M451 102L490 139L451 176" stroke={color} strokeWidth="9" fill="none"/>
      </g>}
    </svg>
    <div className="absolute inset-x-1.5 top-1.5 flex justify-between text-xs font-black">
      <span className="bg-slate-950/90 rounded-md text-white px-2 py-1">慢动作　{bearing(side)}</span>
      <span className="rounded-md px-2 py-1 text-slate-950" style={{background:color}}>{releaseHint(clock,side)}</span>
    </div>
  </div>
}
