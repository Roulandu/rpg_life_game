import {useKit} from './ReadPlay'
import { ContactRing } from './ContactRing'
import { StrikerFace } from './StrikerFace'
import { PitchGrass } from './PitchGrass'
import { memo } from 'react'

const Stands = memo(function Stands() {
  return <>
    <PitchGrass horizon={95}/>
    <path d="M0 123H500M0 224L142 123M500 224L358 123" stroke="white" fill="none" strokeWidth="3"/>
    <g fill="#d8ffff" opacity=".52">
      <path d="M0 0L128 56L0 13ZM0 48L171 86L0 57ZM0 194L118 176L0 205ZM500 6L370 63L500 20ZM500 74L322 96L500 85Z"/>
    </g>
    <path d="M0 258L212 221L88 260M418 260L301 217L500 255" fill="#081c28" opacity=".6" />
    <ellipse cx="246" cy="229" rx="97" ry="12" fill="#093b39" />
  </>
})

function UpperBody({ turn,hit }: { turn: number;hit:boolean }) {
  const {opponent}=useKit()
  return <g transform={'rotate(' + (turn * 22 - 6) + ' 245 142)'} stroke="#09182c" strokeWidth="3" strokeLinejoin="round">
    <g aria-label="摆臂平衡" transform={'rotate('+(14-26*turn)+' 205 89)'}>
      <path d="M198 88Q184 97 181 110L170 119Q158 112 146 114L140 109L128 108L119 112L116 119L125 125L141 125Q157 139 175 139L186 131Q206 122 218 100Z" fill="#ffbd86"/>
      <path d="M144 121L174 133L193 117L201 103L212 102L189 127L174 138L161 134Z" fill="#c46751" stroke="none"/>
      <path d="M139 115L131 114L128 118M125 121L125 116M146 114L140 125" strokeWidth="2"/>
      <path d="M145 114L142 126" stroke="white" strokeWidth="4"/>
    </g>
    <g transform={'rotate('+(turn*34-25)+' 288 96)'}>
      <path d="M272 104Q281 128 310 138L320 130L338 105L351 92L350 82L346 78L337 78L332 83L331 92Q314 103 309 116L294 88Z" fill="#ffbd86"/>
      <path d="M290 110L308 126L331 105L311 137L297 130Z" fill="#c46751" stroke="none"/>
      <path d="M332 88L338 90L339 83M344 82V88" fill="none" strokeWidth="2"/>
      <path d="M331 94L341 100" stroke="white" strokeWidth="5"/>
    </g>
    <path d="M230 61L206 69L186 99L206 114L217 100L213 145L278 145L272 102L284 118L304 97L282 68L259 61Z" aria-label="射手球衣" fill={opponent} />
    <path d="M216 87L229 120L267 142H213ZM282 69L274 101L284 117L303 98Z" fill="#041533" opacity=".4" stroke="none" />
    <path d="M194 95L211 106M280 108L298 90M227 65L245 81L264 65M269 74L229 114" fill="none" stroke="white" strokeWidth="6" />
    <path d="M229 40L233 63L246 73L258 63L264 37Z" fill="#cb7a63" />
    <path d="M205 70L223 65L244 84L270 66L281 70L244 95Z" fill="#f6f5fa" stroke="none"/>
    <path d="M207 110L214 94L216 117L243 137L214 134M277 128L262 123L275 119" fill="#031628" opacity=".52" stroke="none"/>
    <StrikerFace hit={hit} turn={turn}/>
  </g>
}

function Plant({turn}:{turn:number}) {
  if(turn<.52)return null
  const f=Math.min(1,(turn-.52)*3)
  return <g aria-label="支撑脚踏地" transform={'translate(297 234) scale('+(.5+f*.65)+')'}>
    <ellipse rx="32" ry="6" fill="#0d3928" opacity=".65"/>
    <path d="M-33 2L-55 -19L-29 -6L-35 -31L-16 -8M14 -6L54 -39L38 -10L76 -14L40 2Z"
      stroke="#162c26" strokeWidth="2" fill="#ccff66"/>
    <path d="M29 -8L64 -48M42 0L98 -9M-25 -4L-51 -28" stroke="#fbffca" strokeWidth="3"/>
    <path d="M57 -25L70 -33L69 -24ZM79 -15L90 -26L95 -19ZM35 -41L40 -54L46 -48Z" fill="#28893d" stroke="#e8ed81"/>
  </g>
}

function Legs({ turn, hit }: { turn: number; hit: boolean }) {
  const swing = hit ? 12 : -14 - turn * 26
  return <g stroke="#071b31" strokeWidth="3" strokeLinejoin="round">
    <Plant turn={turn}/>
    <g transform={'rotate(' + (12 - 12 * turn) + ' 262 146)'}>
      <path d="M245 149L270 184L277 220L297 222L291 177L272 146Z" fill="#f6a877" />
      <path d="M271 188L293 184L298 219L278 222Z" fill="#fff" />
      <path d="M275 216L298 213L316 223L319 232L275 232Z" fill="#0c2445" stroke={turn > .42 ? '#f7ff50' : '#061829'} strokeWidth="5"/>
      <path d="M285 224L298 219M277 198L292 196" stroke="#ff614b" strokeWidth="4"/>
    </g>
    <g transform={'rotate(' + swing + ' 226 149)'}>
      <path d="M216 135L202 171L208 185L227 208L241 198L226 171L243 147Z" fill="#d88562"/>
      <path d="M209 185L229 177L241 199L227 209Z" fill="#fff"/>
      <path d="M223 206L243 194L259 207L256 215L231 219Z" fill="#101932"/>
    </g>
    <path d="M215 130L275 133L286 158L256 168L244 150L237 166L203 158Z" fill="#172545"/>
    <path d="M217 135L210 155M271 136L280 156" stroke="white" strokeWidth="4"/>
  </g>
}

function ContactFlash({hit}:{hit:boolean}) {
  if(!hit) return null
  return <g aria-label="脚背触球" fill="#f7ff69" stroke="white" strokeWidth="2">
    <path d="M-61 -50L-17 -26L-29 -71L-4 -31L19 -60L12 -26L72 -38L26 -10L64 5L21 12L-19 16L-72 -5L-25 -12Z"/>
    <path d="M-108 -48L-44 -27M39 -15L97 -38M-74 24L-38 12" strokeWidth="5"/>
  </g>
}

function ballMotion(push:number,flight:number) {
  const depth=flight/(2-flight)
  return 'translate('+(249+push+depth*184)+' '+(227-depth*66-Math.sin(flight*Math.PI)*26)+') scale('+(1+depth*1.7)+')'
}

function Streak({flight}:{flight:number}){
  if(!flight)return null
  return <g aria-label="球速拖影">
    {[.12,.08,.04].map(delay=><circle key={delay} transform={ballMotion(0,Math.max(0,flight-delay))}
      r="20" fill="#f4fbfc" opacity={.44-delay*2.8}/>)}
  </g>
}

type Props = { roll?:number; flight?:number; blind?:boolean; delta?:number; margin?:number; defense: boolean; turn: number; direction: number; hit: boolean }

function Arrival({roll=0,flight=0,defense,hit,delta,margin=0}:Props){
  const push = defense ? roll+Number(hit)*27 : 0
  return <>
      {!defense && <Streak flight={flight}/>}
      <g aria-label={defense?(roll?'变向触球':undefined):'射向球门的来球'} transform={ballMotion(push,defense?0:flight)}>
        <ContactFlash hit={hit && flight<.26}/>
        {delta != null && <ContactRing delta={delta} margin={margin}/>}
        <circle r="20" fill="white" stroke="#071b31" strokeWidth="3"/>
        <path d="M-9 -4L0 -11L9 -4L6 6H-6ZM-18 -7L-10 -5L-15 4L-20 6ZM18 -7L10 -5L15 4L20 6ZM-8 18L0 12L8 18Z" fill="#0b2546"/>
      </g>
  </>
}

function FootSignal({direction}:{direction:number}){
  const left=direction<0
  return <g aria-label="脚边变向信号" transform={'translate('+(left?125:375)+' 206)'}>
    <path transform={'scale('+direction+' 1)'} d="M-53 -19H22V-31L65 0L22 31V19H-53Z" stroke="#091c2f" strokeWidth="4" fill="#e3ff44"/>
    <text x={left?6:-6} y="9" fill="#091c2f" textAnchor="middle" fontSize="25" fontWeight="950">{left?'封左':'封右'}</text>
  </g>
}

export function KickCloseup(props:Props){
  const {direction,turn,hit,blind,defense}=props
  const side = direction < 0 ? '左' : '右'
  return <svg viewBox="0 0 500 260" className="w-full rounded-xl" role="img" aria-label={'射手重心压向' + side + '边'}>
    <Stands />
    <g transform={direction < 0 ? 'translate(500 0) scale(-1 1)' : undefined}>
      <Legs turn={turn} hit={hit} />
      <UpperBody turn={turn} hit={hit}/>
      <Arrival {...props}/>
      {!blind && <g opacity={Math.min(1,Math.max(0,(turn - .38) * 3))}>
        <path d="M328 214L411 214L396 197L456 221L396 245L411 228H328Z" fill={hit ? '#ffff45' : '#fbfff6'} stroke="#082638" strokeWidth="4"/>
      </g>}
    </g>
    {blind && defense && hit && <FootSignal direction={direction}/>}
    {!blind && <g transform={'translate(' + (direction > 0 ? 402 : 98) + ' 162)'} opacity={turn > .55 ? 1 : 0}>
      <path d="M-69 -19L78 -24L66 18L-77 23Z" fill="#071d33" />
      <text fill="#fbff7e" textAnchor="middle" y="8" fontSize="24" fontWeight="900">{defense ? '变向' : '支撑脚'} · {side}</text>
    </g>}
  </svg>
}
