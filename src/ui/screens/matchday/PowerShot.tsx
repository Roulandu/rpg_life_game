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

export function BallWindow({style:s,beat,crowded}:{style:{start:number;end:number}|undefined;beat:number;crowded?:boolean}){
  if(!s)return null
  const cue=beat<s.start?'等一等':beat>s.end?'等下轮':crowded?'门将靠近':'现在踢'
  const color=cue==='现在踢'?'#eaff50':'#fff'
  return <g transform="translate(14 198)" aria-label="场内出脚时机" data-window={s.start+'–'+s.end}>
    <rect width="168" height="70" rx="10" fill="#051428" opacity=".94"/>
    <text x="14" y="29" fill={color} fontWeight="900" fontSize="21">{cue}</text>
    <rect x="14" y="43" width="140" height="9" rx="4" fill="#547184"/>
    <rect x={14+s.start*1.4} y="43" width={(s.end-s.start)*1.4} height="9" fill="#ceff56"/>
    <path d={'M'+(14+beat*1.4)+' 36v23'} stroke="white" strokeWidth="5"/>
  </g>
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

export function StrikeTime({style:s,beat,replay}:{style:Style;beat:number;replay?:boolean}){
  if(!s)return null
  const diff=beat<s.start?beat-s.start:beat>s.end?beat-s.end:0
  const when=diff===0?'正好':diff<0?'早了 '+(-diff)+' 格':'晚了 '+diff+' 格'
  return <section aria-label="射门出脚窗口" className="my-1 px-1 text-xs font-bold tabular-nums">
    <div className="flex justify-between"><span>{replay?'出脚回看':'出脚时机'} {s.start}–{s.end}　当前 {beat}</span>
      <b className={diff?'text-orange-300':'text-lime-300'}>{when}</b></div>
    <div className="relative my-2 h-2 rounded bg-slate-600">
      <span className="absolute h-2 rounded bg-lime-400" style={{left:s.start+'%',width:s.end-s.start+'%'}}/>
      <span className="absolute -top-1 h-4 w-1 border border-slate-900 bg-white" style={{left:beat+'%'}}/>
    </div>
  </section>
}
