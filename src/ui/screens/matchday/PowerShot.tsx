import { strikeStyle, type KeyMoment } from '../../../domain'

type Style = ReturnType<typeof strikeStyle>
export function techniqueCue(s: Style, beat: number, fallback:string) {
  if (!s) return fallback
  if (beat < s.start) return '准备'
  return beat <= s.end ? '现在出脚' : '等下一次摆腿'
}

export function zoneName(s: Style, i:number, chip:boolean) {
  if (i===1) return chip ? '挑向中路' : '中路'
  const side=i===0?'左':'右'
  return side + (s && s.zone!=='两侧' ? s.zone : '角')
}

export function FlightZones({style:s}:{style:Style}) {
  if (!s) return null
  return <g stroke="#e3ff57" fill="#e3ff5733" strokeWidth="3" strokeDasharray="6 3">
    {[43,358].map(x=><rect key={x} x={x} y={38+(s.y-8)*7-20} width="99" height="40" rx="6"/>)}
  </g>
}

export function shotMotion(m:KeyMoment, id:string, t:number) {
  const s=strikeStyle(m,id)
  if (s?.title==='电梯球') return {lift:78*t*t*(1-t)*5.5, bend:8*Math.sin(t*4*Math.PI)}
  if (/:lob@/.test(id)) return {lift:Math.sin(t*Math.PI)*100,bend:0}
  const curl=s?.title==='外旋弧线'
  const h=/(^|:)panenka@/.test(id)?106:s?.y===23?7:26
  return {lift:Math.sin(t*Math.PI)*h,bend:curl?Math.sin(t*Math.PI)*89:0}
}

export function Charge({style:s,power,change}:{style:Style;power:number;change:(p:number)=>void}) {
  return <>
    {s && <p className="text-xs font-bold mt-2">{s.title} · {s.zone} · 力度 {s.min}–{s.max}　{s.hint}</p>}
    <label className="flex min-h-11 items-center gap-3 text-xs font-bold tabular-nums">
      <span className="w-16">力度 {power}</span>
      <span className="relative flex flex-1 items-center">
        {s && <span className="absolute h-5 rounded bg-lime-400/50" style={{left:s.min+'%',width:(s.max-s.min)+'%'}}/>}
        <input type="range" aria-label="射门力度" className="relative w-full accent-teal" value={power} onChange={e => change(+e.target.value)}/>
      </span>
    </label>
  </>
}
