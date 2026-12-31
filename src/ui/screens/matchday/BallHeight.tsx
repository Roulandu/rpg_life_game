type Spot={x:number;y:number}

export function flightKind(id:string) {
  if(id.includes(':curl:'))return '外旋变线'
  if(id.includes(':skip:'))return '门前反弹'
}

export function ballAt(end:Spot,t:number,kind?:string){
  const swing=kind==='外旋变线'?(end.x<50?1:-1)*Math.sin(Math.PI*t)*80:0
  const x=250+(end.x*5-250)*t+swing
  const low=end.y>=50
  const hop=kind==='门前反弹'?Math.max(0,1-Math.abs(t-.62)/.38):0
  const base=148+(end.y*3-148)*t-(low?6:37)*Math.sin(Math.PI*t)
  const turf=155+124*t
  return {x,y:base+(turf-base-8)*hop,turf}
}

export function HeightLine({end,t,kind}:{end:Spot;t:number;kind?:string}){
  const {x,y,turf}=ballAt(end,t,kind)
  const low=end.y>=50
  const trace=Array.from({length:14},(_,i)=>ballAt(end,i*t/13,kind))
  return <g aria-label="门线腰高参照">
    <path d="M6 150H494" stroke="#e6fafb" strokeWidth="2" strokeDasharray="10 9" opacity=".62"/>
    <path d="M4 130H72L64 160H4Z" fill="#061936"/>
    <text x="11" y="152" fill="white" fontSize="20" fontWeight="bold">腰线</text>
    <ellipse cx={x} cy={turf} rx={10+24*t} ry={3+t*5} fill="#051b28" opacity=".62"/>
    <path d={'M'+x+' '+y+'V'+turf} stroke="#dff8fa" strokeWidth="2" strokeDasharray="5 6"/>
    <polyline aria-label={kind} points={trace.map(p=>p.x+','+p.y).join(' ')} fill="none" stroke={low?'#e9ff55':'#98edff'}
      strokeWidth={4+6*t} strokeLinecap="round"/>
    {trace.filter((_,i)=>i%4===1).map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={4+i*2} fill="#faffff" opacity=".6"/>)}
  </g>
}

export function ReadHeight({end,hand}:{end:Spot;hand:Spot}){
  const cue=end.y<50?'球越过腰线，球影落在下方':'球贴近草皮，球影跟在脚下'
  const side=(end.x<50)===(hand.x<50)
  const height=(end.y<50)===(hand.y<50)
  const read=!side?'先看球偏向哪根门柱':height?'方向和高度都对了':'方向对了，高低相反'
  return <p className="text-sm leading-6">{cue}。{read}。</p>
}
