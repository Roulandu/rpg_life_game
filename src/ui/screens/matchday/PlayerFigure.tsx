export type Pose = {
  x: number; y: number; shirt: number; angle: number; stride: number; kick: number
  rival: boolean; color?: string; keeper?: boolean; slot?: number
}

const ink = '#07192e'
const skin = '#ffc693'

function Boot({ p, side }: { p: Pose; side: number }) {
  const stride = side * p.stride
  const strike = side > 0 ? p.kick : 0
  const hip = side * 5
  const tucked=Math.max(0,stride)
  const thigh = side * (-10 - tucked*19) - stride * 13 - strike * 48
  const shin = side * (8 + tucked*55) + stride*9 - strike*30
  const foot = -thigh * .38 + side * 12
  return <g transform={'translate(' + hip + ' -34) rotate(' + thigh + ') scale(1 '+(1.14-tucked*.24)+')'}>
    <path d="M-5 0H5L4 14L1 19L-4 16Z" fill={skin}/>
    <path d="M-5 1L-3 15L3 17L1 9L5 5Z" stroke="none" fill="#c76e4c"/>
    <g data-limb={side === 1 ? 'shin-right' : 'shin-left'} transform={'translate(0 15) rotate(' + shin + ')'}>
      <path d="M-3 0H4L4 6L2 14H-2L-4 6Z" fill="#f6faf4"/>
      <path d="M-3 2H4M-2 5H3" stroke={ink} strokeWidth="1.3"/>
      <path d="M-3 6L1 14H-2Z" fill="#87a5c4" stroke="none"/>
      <g transform={'translate(0 13) rotate(' + foot + ') scale(' + side + ' 1)'}>
        <path d="M-3 0H2L10 3V5L-3 4Z" fill={p.rival ? '#ff9561' : '#e6ff38'}/>
        <path d="M2 2L5 3M-1 5V6M7 5V6"/>
      </g>
    </g>
    <path d="M-6 -3H6L7 9L-5 10Z" fill="#152847"/>
    <path d="M-5 7H5" stroke="white" strokeWidth="1.5"/>
  </g>
}

function KitArm({p,side}:{p:Pose;side:number}) {
  const swing=side*p.stride
  const kit=p.color??(p.rival?'#f8383f':'#18cddd')
  const reach=Math.min(1,Math.abs(p.angle)/55)
  const shoulder=p.keeper?54+reach*35:18+reach*36+p.kick*27
  const elbow=p.keeper?-45:-20-swing*42-reach*12
  return <g data-limb={side===1?'arm-right':'arm-left'}
    transform={'translate('+side*11+' -53) scale('+side+' 1) rotate('+(-shoulder+swing*26)+')'}>
    <path d="M-4 0H4L4 15L-3 16Z" fill={skin}/>
    <path d="M-4 -3L4 -3L6 8L-5 9Z" fill={kit}/>
    <path d="M-4 6H5" fill="none" stroke="white" strokeWidth="2"/>
    <g transform={'translate(0 14) rotate('+elbow+')'}>
      <path d="M-3 -1L4 -1L2 12H-2Z" fill={p.keeper?kit:skin}/>
      <path d="M-2 0L3 9L-2 10Z" fill={ink} opacity=".25" stroke="none"/>
      {p.keeper?<g data-mitt={side} fill="#fafff9">
        <path d="M-4 9H4L8 14L6 18L4 16L4 23H-2L-6 19Z"/>
        <path d="M-5 12H5" stroke="#26e7dc" strokeWidth="3"/>
        <path d="M0 21V18M-3 19V17"/>
      </g>:<path d="M-3 10L3 10L5 14L1 17L-3 15Z" fill={skin}/>}
      <path d="M-3 9H3" stroke="#fff" strokeWidth="2"/>
    </g>
  </g>
}

function Head({ front, shirt }: { front: boolean; shirt: number }) {
  const hair = shirt % 3 === 1 ? '#874a2c' : '#102238'
  return <g transform="translate(0 -66)">
    <path d="M-4 4L-5 10L0 13L5 10L4 4Z" fill="#dd875a"/>
    <path d="M-7 -4L-6 4L-1 8L4 6L7 0L5 -6Z" fill={skin}/>
    {!front && <path d="M-7 -2H7L5 5L2 4L1 7L-5 5Z" fill={hair} />}
    <path d="M-7 1L-10 -6L-6 -5L-6 -10L-3 -8L3 -11L2 -8L9 -9L7 -5L10 -3L6 1L4 -3L0 -1L1 -4L-5 -2L-5 2Z" fill={hair}/>
    <path d="M-5 -6L-1 -5L4 -7" fill="none" stroke="#67809a" strokeWidth="1"/>
    {front && <path d="M-5 0L-1 1M1 1L5 0M-1 5H2" fill="none"/>}
  </g>
}

function Jersey({ p }: { p: Pose }) {
  const kit = p.color ?? (p.rival ? '#f8383f' : '#18cddd')
  const size = p.rival ? 11 : 16
  return <>
    <path d="M-6 -59L-14 -56L-11 -46L-9 -37L-11 -32L0 -30L11 -32L9 -36L11 -46L14 -56L6 -59L0 -56Z"
      fill={kit}/>
    <path d="M-10 -49L-4 -36L6 -38L-3 -34L11 -32L-11 -31L-9 -38Z" fill={ink} opacity=".47" stroke="none"/>
    <path d="M-13 -55L-7 -57M7 -57L13 -55M-6 -58L0 -55L6 -58" fill="none" stroke="white" strokeWidth="1.7"/>
    <path d="M-11 -50L-8 -41L-10 -36M11 -50L8 -41L10 -36" fill="none" stroke="#fff" opacity=".55"/>
    <text textAnchor="middle" y="-36" fill="white" stroke={ink} strokeWidth="3" paintOrder="stroke"
      fontSize={size} fontWeight="1000" fontFamily="Arial, sans-serif">{p.shirt}</text>
    {p.rival && <path d="M4 -53H9L8 -49L6 -48L4 -49Z" fill="#ffda49" strokeWidth="1"/>}
  </>
}

export function Athlete({ pose: p }: { pose: Pose }) {
  const scale = .56 + p.y / 343
  const twist = p.kick * 15 + p.stride * 5
  const hop = Math.abs(p.stride)*1.3 + p.kick*2
  const label = p.rival ? '对方 ' + p.shirt + ' 号 · 正面' : '本方 ' + p.shirt + ' 号 · 背面'
  return <g data-plant={p.stride>=0?'left':'right'} aria-label={label} transform={'translate(' + p.x + ' ' + p.y + ') scale(' + scale + ')'}>
    <ellipse rx="24" ry="5" fill="#021e25" opacity=".35"/>
    <path d="M-12 0L-39 11L-25 13L11 3Z" fill="#062733" opacity=".25"/>
    <g stroke={ink} strokeWidth="1.55" strokeLinejoin="round" strokeLinecap="round"
      transform={'translate(0 ' + -hop + ') rotate(' + p.angle + ' 0 -14)'}>
      <Boot p={p} side={-1}/><Boot p={p} side={1}/>
      <path d="M-10 -34H10L11 -28H-11Z" fill="#152847"/>
      <g transform={'rotate(' + twist + ' 0 -30)'}>
        <KitArm p={p} side={-1}/><KitArm p={p} side={1}/>
        <Jersey p={p}/><Head front={p.rival} shirt={p.shirt}/>
      </g>
    </g>
  </g>
}
