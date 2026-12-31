function Hand({right,reach}:{right:boolean;reach:number}){
  const turn=reach>0?13:reach<0?-7:0
  const lift=reach>0?44:reach<0?-18:0
  const mirror=right?'translate(500 0) scale(-1 1) ':''
  return <g transform={mirror+'translate(0 '+(-lift)+') rotate('+turn+' 32 255)'} stroke="#05152c" strokeLinejoin="round" strokeWidth="3">
    <path d="M-15 304V239L28 214L74 251L35 314Z" fill="#123655"/>
    <path d="M-8 252L39 278L13 300H-8Z" fill="#22acb0"/>
    <path d="M8 216L5 192Q3 181 11 181L19 186L23 169Q27 162 35 169L39 160Q46 155 53 164L61 154Q72 151 72 163L66 184L77 171Q88 168 89 181L74 212L89 204Q105 200 105 214L77 241L59 249L45 255L11 237Z" fill="#f8fcff"/>
    <path d="M10 224L28 232L68 221L53 236L74 231L88 219L73 242L48 252L12 239Z" fill="#7096ac" stroke="none"/>
    <path d="M19 186L17 208M35 169L29 199M53 164L45 194M66 184L58 204M74 212L63 223" fill="none"/>
    <path d="M7 194L18 196M22 182L32 184M38 175L49 178M55 173L67 178M70 191L83 197" stroke="#098986" strokeWidth="6"/>
    <path d="M14 216L53 203L45 214L65 209L34 229L39 218Z" fill="#ddff44" strokeWidth="2.5"/>
    <path d="M-5 224L54 251L44 273L-9 249Z" fill="#102744"/>
    <path d="M-4 231L44 254L40 263L-4 243Z" fill="#abf33b" stroke="none"/>
    <path d="M81 213L91 211M8 199L10 207M23 191L22 201M39 182L36 194" stroke="#7096ac" strokeWidth="2"/>
  </g>
}

export function GloveView({side}:{side:number}){
  return <svg aria-label="门将手套" viewBox="0 0 500 260" className="pointer-events-none absolute inset-0 h-full w-full rounded-xl">
    <Hand right={false} reach={-side}/>
    <Hand right reach={side}/>
  </svg>
}
