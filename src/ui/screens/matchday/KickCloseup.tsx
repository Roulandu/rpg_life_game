import { ContactRing } from './ContactRing'
import { memo } from 'react'

const Stands = memo(function Stands() {
  return <>
    <rect width="500" height="260" fill="#0c243d" />
    <path d="M0 0L500 38V82H0Z" fill="#173455" />
    <path d="M0 80H500M0 56L500 63M0 22L500 42" stroke="#8ab5ca" strokeWidth="10" strokeDasharray="3 5 4 7 2 4" opacity=".65"/>
    <path d="M0 2L500 30M0 85H500" stroke="#fff9d2" strokeDasharray="16 4" strokeWidth="8" />
    <path d="M0 95H500V260H0Z" fill="#0b7756"/>
    <path d="M0 95L192 95L49 260H0ZM315 95L377 95L500 198V260H444Z" fill="#2b9d68"/>
    <path d="M0 123H500M0 224L142 123M500 224L358 123" stroke="white" fill="none" strokeWidth="3"/>
    <g fill="#d8ffff" opacity=".52">
      <path d="M0 0L128 56L0 13ZM0 48L171 86L0 57ZM0 194L118 176L0 205ZM500 6L370 63L500 20ZM500 74L322 96L500 85Z"/>
    </g>
    <path d="M0 258L212 221L88 260M418 260L301 217L500 255" fill="#081c28" opacity=".6" />
    <ellipse cx="246" cy="229" rx="97" ry="12" fill="#093b39" />
  </>
})

function UpperBody({ turn }: { turn: number }) {
  return <g transform={'rotate(' + (turn * 22 - 6) + ' 245 142)'} stroke="#09182c" strokeWidth="3" strokeLinejoin="round">
    <path d="M210 82L181 123L149 117L141 110L126 113L124 124L142 131L191 146L229 100M283 84L308 113L350 92L362 81L378 83L375 94L352 106L303 140L263 102"
      fill="#f9bb87" />
    <path d="M230 61L206 69L186 99L206 114L217 100L213 145L278 145L272 102L284 118L304 97L282 68L259 61Z" fill="#fb403f" />
    <path d="M216 87L229 120L267 142H213ZM282 69L274 101L284 117L303 98Z" fill="#a51536" stroke="none" />
    <path d="M194 95L211 106M280 108L298 90M227 65L245 81L264 65M269 74L229 114" fill="none" stroke="white" strokeWidth="6" />
    <path d="M229 40L233 63L246 73L258 63L264 37Z" fill="#cb7a63" />
    <path d="M222 37L229 56L245 66L261 54L265 28L238 16Z" fill="#ffbb85" />
    <path d="M223 49L209 29L220 30L212 17L231 20L234 8L246 16L266 7L262 17L277 15L267 35L260 44L258 28L237 42L242 30L226 40Z" fill="#101c34"/>
    <path d="M228 41L240 45M250 44L261 38M243 55L251 54" strokeWidth="3" />
    <path d="M216 27L271 21L268 25L221 32Z" stroke="none" fill="#ff605a"/>
  </g>
}

function Legs({ turn, hit }: { turn: number; hit: boolean }) {
  const swing = hit ? 12 : -14 - turn * 26
  return <g stroke="#071b31" strokeWidth="3" strokeLinejoin="round">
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

type Props = { blind?:boolean; delta?:number; margin?:number; defense: boolean; turn: number; direction: number; hit: boolean }

export function KickCloseup({ blind, delta, margin=0, defense, turn, direction, hit }: Props) {
  const side = direction < 0 ? '左' : '右'
  const push = defense ? Number(hit)*27 : 0
  return <svg viewBox="0 0 500 260" className="w-full rounded-xl" role="img" aria-label={'射手重心压向' + side + '边'}>
    <Stands />
    <g transform={direction < 0 ? 'translate(500 0) scale(-1 1)' : undefined}>
      <Legs turn={turn} hit={hit} />
      <UpperBody turn={turn} />
      <g transform={'translate(' + (249 + push) + ' 227)'}>
        <ContactFlash hit={hit}/>
        {delta != null && <ContactRing delta={delta} margin={margin}/>}
        <circle r="20" fill="white" stroke="#071b31" strokeWidth="3"/>
        <path d="M-9 -4L0 -11L9 -4L6 6H-6ZM-18 -7L-10 -5L-15 4L-20 6ZM18 -7L10 -5L15 4L20 6ZM-8 18L0 12L8 18Z" fill="#0b2546"/>
      </g>
      {!blind && <g opacity={Math.min(1,Math.max(0,(turn - .38) * 3))}>
        <path d="M328 214L411 214L396 197L456 221L396 245L411 228H328Z" fill={hit ? '#ffff45' : '#fbfff6'} stroke="#082638" strokeWidth="4"/>
      </g>}
    </g>
    {!blind && <g transform={'translate(' + (direction > 0 ? 402 : 98) + ' 162)'} opacity={turn > .55 ? 1 : 0}>
      <path d="M-69 -19L78 -24L66 18L-77 23Z" fill="#071d33" />
      <text fill="#fbff7e" textAnchor="middle" y="8" fontSize="24" fontWeight="900">{defense ? '变向' : '支撑脚'} · {side}</text>
    </g>}
  </svg>
}
